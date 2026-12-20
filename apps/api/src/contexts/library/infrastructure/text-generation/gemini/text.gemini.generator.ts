import {
  ApiError,
  BlockedReason,
  FinishReason,
  GoogleGenAI,
  ThinkingLevel,
  type Content,
  type GenerateContentResponse,
} from '@google/genai';
import { z } from 'zod';
import { type CallContext } from '@core/call-context';
import { BadResponseError, InputTooLargeError, InvalidDataError, TimeoutError, UnavailableError } from '@core/errors';
import { type TextGenerationFinishReason } from '@kernels/application';
import { classifyInfrastructureRetry, resiliencePipeline, type ResilienceAttempt } from '@kernels/infrastructure';
import { type TextGenerationRequest, type TextGenerationResult, type TextGenerator } from '@contexts/library/application/ports';
import { traceGeminiGeneration } from './gemini.tracing';

const INPUT_TOKEN_LIMIT_MESSAGE = 'exceeds the maximum number of tokens';

const THINKING_LEVEL = {
  low: ThinkingLevel.LOW,
  medium: ThinkingLevel.MEDIUM,
  high: ThinkingLevel.HIGH,
} as const;

const geminiApiErrorSchema = z.object({
  error: z.object({
    message: z.string(),
  }),
});

export interface GeminiConfig {
  readonly apiKey: string;
}

export interface TextGeminiGeneratorOptions {
  readonly model: 'gemini-3.5-flash-lite' | 'gemini-3.8-flash' | 'gemini-4-hydrogen' | 'gemini-4-neon' | 'gemini-4-carbon';
  readonly thinkingLevel: keyof typeof THINKING_LEVEL;
}

export class TextGeminiGenerator implements TextGenerator {
  private readonly client: GoogleGenAI;

  constructor(
    config: GeminiConfig,
    private readonly options: TextGeminiGeneratorOptions,
  ) {
    this.client = new GoogleGenAI({
      apiKey: config.apiKey,
      httpOptions: { retryOptions: { attempts: 1 } },
    });
  }

  async generate(request: TextGenerationRequest, context: CallContext): Promise<TextGenerationResult> {
    const contents = TextGeminiGenerator.parseContents(request.input);

    return resiliencePipeline()
      .retry({
        maxRetries: context.maxRetries,
        baseDelayMs: 500,
        maxDelayMs: 5_000,
        classify: classifyInfrastructureRetry,
      })
      .timeout({
        deadline: context.deadline,
        attemptTimeoutMs: 30_000,
      })
      .execute((attempt) => this.generateOnce(request, contents, attempt));
  }

  private async generateOnce(
    request: TextGenerationRequest,
    contents: Content[],
    attempt: ResilienceAttempt,
  ): Promise<TextGenerationResult> {
    return traceGeminiGeneration(this.options.model, request, async () => {
      let response: GenerateContentResponse;

      try {
        response = await this.client.models.generateContent({
          model: this.options.model,
          contents,
          config: {
            systemInstruction: request.instructions,
            maxOutputTokens: request.maxOutputTokens,
            thinkingConfig: { thinkingLevel: THINKING_LEVEL[this.options.thinkingLevel] },
            abortSignal: attempt.signal,
          },
        });
      } catch (error: unknown) {
        throw TextGeminiGenerator.toError(error, attempt);
      }

      return {
        response,
        result: {
          text: TextGeminiGenerator.extractText(response),
          model: response.modelVersion ?? this.options.model,
          finishReason: TextGeminiGenerator.toFinishReason(response),
        },
      };
    });
  }

  private static parseContents(input: TextGenerationRequest['input']): Content[] {
    const startsWithUser = input.at(0)?.role === 'user';
    if (!startsWithUser) {
      throw new InvalidDataError({
        code: 'gemini.first_message_not_user',
        message: 'Gemini input must start with a user message',
        details: { fields: ['input'] },
      });
    }

    const isPrefill = input.at(-1)?.role === 'assistant';
    if (isPrefill) {
      throw new InvalidDataError({
        code: 'gemini.prefill_unsupported',
        message: 'Gemini models used here do not accept a prefilled assistant message',
        details: { fields: ['input'] },
      });
    }

    const contents: Content[] = [];
    for (const { role, content } of input) {
      const geminiRole = role === 'assistant' ? 'model' : 'user';
      const last = contents.at(-1);
      if (last?.role === geminiRole && last.parts) {
        last.parts.push({ text: content });
        continue;
      }

      contents.push({ role: geminiRole, parts: [{ text: content }] });
    }

    return contents;
  }

  private static extractText(response: GenerateContentResponse): string {
    const parts = response.candidates?.[0]?.content?.parts ?? [];

    return parts.map((part) => (part.thought ? '' : (part.text ?? ''))).join('');
  }

  private static toFinishReason(response: GenerateContentResponse): TextGenerationFinishReason {
    if (TextGeminiGenerator.isPromptBlocked(response.promptFeedback?.blockReason)) return 'refused';

    const candidate = response.candidates?.[0];
    if (!candidate) {
      throw new InvalidDataError({
        code: 'gemini.empty_response',
        message: 'Gemini returned no candidates',
        details: { fields: ['candidates'] },
      });
    }

    switch (candidate.finishReason) {
      case FinishReason.STOP:
        return 'completed';
      case FinishReason.MAX_TOKENS:
      case FinishReason.CONTINUATION:
        return 'truncated';
      case FinishReason.SAFETY:
      case FinishReason.RECITATION:
      case FinishReason.BLOCKLIST:
      case FinishReason.PROHIBITED_CONTENT:
      case FinishReason.SPII:
      case FinishReason.ESCALATION:
      case FinishReason.PUP_LIMITED_DISABLED:
      case FinishReason.MODEL_ARMOR:
        return 'refused';
      default:
        throw new InvalidDataError({
          code: 'gemini.unexpected_finish_reason',
          message: `Gemini stopped for an unexpected reason: ${candidate.finishReason ?? 'missing'}`,
          details: { fields: ['finishReason'] },
        });
    }
  }

  private static isPromptBlocked(reason: BlockedReason | undefined): boolean {
    switch (reason) {
      case undefined:
      case BlockedReason.BLOCKED_REASON_UNSPECIFIED:
        return false;
      default:
        return true;
    }
  }

  private static toError(error: unknown, attempt: ResilienceAttempt): Error {
    if (TextGeminiGenerator.isTimeout(error, attempt)) {
      return new TimeoutError({
        code: 'gemini.request_timeout',
        message: 'Gemini did not respond in time',
        details: { deadlineBound: attempt.deadlineBound },
        cause: error,
      });
    }

    if (TextGeminiGenerator.isNetworkError(error)) {
      return new UnavailableError({
        code: 'gemini.request_failed',
        message: 'Gemini API is unavailable',
        details: {},
        cause: error,
      });
    }

    if (TextGeminiGenerator.isInputTooLarge(error)) {
      return new InputTooLargeError({
        code: 'gemini.input_too_large',
        message: 'Input exceeds what the Gemini model can take',
        details: { statusCode: error.status },
        cause: error,
      });
    }

    if (error instanceof ApiError) {
      return new BadResponseError({
        code: 'gemini.bad_response',
        message: `Gemini returned an error response: ${error.status}`,
        details: { statusCode: error.status },
        cause: error,
      });
    }

    if (error instanceof SyntaxError) {
      return new InvalidDataError({
        code: 'gemini.invalid_response',
        message: 'Gemini returned a malformed JSON response',
        details: { fields: ['body'] },
        cause: error,
      });
    }

    return error instanceof Error ? error : new Error(String(error));
  }

  private static isTimeout(error: unknown, attempt: ResilienceAttempt): boolean {
    if (attempt.signal.aborted) return true;

    return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
  }

  private static isNetworkError(error: unknown): boolean {
    return error instanceof TypeError && error.message === 'fetch failed';
  }

  private static isInputTooLarge(error: unknown): error is ApiError {
    if (error instanceof ApiError) {
      if (error.status === 413) return true;

      return (
        error.status === 400 && (TextGeminiGenerator.parseApiErrorMessage(error.message)?.includes(INPUT_TOKEN_LIMIT_MESSAGE) ?? false)
      );
    }

    return false;
  }

  private static parseApiErrorMessage(message: string): string | undefined {
    try {
      const envelope = geminiApiErrorSchema.safeParse(JSON.parse(message));

      return envelope.success ? envelope.data.error.message : undefined;
    } catch {
      return undefined;
    }
  }
}
