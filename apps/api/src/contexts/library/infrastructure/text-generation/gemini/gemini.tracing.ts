import { type GenerateContentResponse } from '@google/genai';
import { SpanKind, SpanStatusCode, trace } from '@opentelemetry/api';
import { type TextGenerationRequest, type TextGenerationResult } from '@contexts/library/application/ports';

const TRACER_NAME = 'sheska.text-generation.gemini';

export interface GeminiTracedOutput {
  readonly result: TextGenerationResult;
  readonly response: GenerateContentResponse;
}

export function traceGeminiGeneration(
  model: string,
  request: TextGenerationRequest,
  operation: () => Promise<GeminiTracedOutput>,
): Promise<TextGenerationResult> {
  const tracer = trace.getTracer(TRACER_NAME);

  return tracer.startActiveSpan(
    `generate_content ${model}`,
    {
      kind: SpanKind.CLIENT,
      attributes: {
        'gen_ai.operation.name': 'generate_content',
        'gen_ai.provider.name': 'gcp.gemini',
        'gen_ai.request.model': model,
        'gen_ai.request.max_tokens': request.maxOutputTokens,
        'gen_ai.system_instructions': JSON.stringify([{ type: 'text', content: request.instructions }]),
        'gen_ai.input.messages': JSON.stringify(request.input.map(({ role, content }) => ({ role, parts: [{ type: 'text', content }] }))),
      },
    },
    async (span) => {
      try {
        const { result, response } = await operation();

        span.setAttribute('gen_ai.response.model', result.model);
        span.setAttribute(
          'gen_ai.output.messages',
          JSON.stringify([{ role: 'assistant', parts: [{ type: 'text', content: result.text }], finish_reason: result.finishReason }]),
        );
        const rawFinishReason = response.candidates?.[0]?.finishReason;
        if (rawFinishReason) span.setAttribute('gen_ai.response.finish_reasons', [rawFinishReason]);
        if (typeof response.usageMetadata?.promptTokenCount === 'number') {
          span.setAttribute('gen_ai.usage.input_tokens', response.usageMetadata.promptTokenCount);
        }
        if (typeof response.usageMetadata?.candidatesTokenCount === 'number') {
          span.setAttribute('gen_ai.usage.output_tokens', response.usageMetadata.candidatesTokenCount);
        }

        return result;
      } catch (error: unknown) {
        span.recordException(error instanceof Error ? error : new Error(String(error)));
        span.setStatus({ code: SpanStatusCode.ERROR });

        throw error;
      } finally {
        span.end();
      }
    },
  );
}
