import { z } from 'zod';
import { callContext } from '@core/call-context';
import { type TextGenerationResult, type TextGenerator } from '@contexts/library/application/ports';
import { type PostSummary } from '@contexts/library/domain';
import { type PostSummaryPrompt } from '@contexts/library/application/use-cases/post-summary/post-summary.prompt';
import {
  GenerateInformativePostSummaryUseCase,
  type GenerateInformativePostSummaryResult,
} from '@contexts/library/application/use-cases/post-summary/generate-informative-post-summary.use-case';
import {
  buildCapturingSummaryRepository,
  buildExamplePostQuery,
  buildRecordingTextGenerator,
  EXAMPLE_POST_ID,
  SILENT_LOGGER,
} from './fakes';

const exampleInputSchema = z.object({ body: z.string() });

export interface PostSummaryTaskOptions {
  readonly prompt: PostSummaryPrompt;
  readonly createGenerator: () => TextGenerator;
}

export function buildPostSummaryTask({ prompt, createGenerator }: PostSummaryTaskOptions) {
  return async (input: Record<string, unknown>) => {
    const { body } = exampleInputSchema.parse(input);
    const recorded = buildRecordingTextGenerator(createGenerator());
    const summaries = buildCapturingSummaryRepository();
    const useCase = new GenerateInformativePostSummaryUseCase(
      buildExamplePostQuery(body),
      summaries.repository,
      recorded.generator,
      prompt,
      SILENT_LOGGER,
    );

    const result = await useCase.execute({ postId: EXAMPLE_POST_ID }, callContext({ deadlineMs: 90_000, maxRetries: 0 }));

    return toTaskOutput(result, summaries.getSaved(), recorded.results);
  };
}

function toTaskOutput(result: GenerateInformativePostSummaryResult, saved: PostSummary | null, results: readonly TextGenerationResult[]) {
  const last = results.at(-1);
  const drafts = results.map(({ text }) => text);

  switch (result.kind) {
    case 'skipped':
      throw new Error(`GenerateInformativePostSummaryUseCase skipped the example: ${result.reason}`);
    case 'failed': {
      const { failure } = result;

      return {
        text: '',
        finishReason: last?.finishReason,
        model: last?.model,
        outcome: failure.reason,
        attempts: results.length,
        failure: failure.reason === 'rejected' ? { gate: failure.gate, explanation: failure.explanation } : null,
        drafts,
      };
    }
    case 'completed': {
      const outcome = saved?.getProps().outcome;
      if (outcome?.kind !== 'completed') throw new Error('GenerateInformativePostSummaryUseCase did not save a completed summary');

      return {
        text: outcome.sentences.join(' '),
        finishReason: last?.finishReason,
        model: outcome.model,
        outcome: 'accepted' as const,
        attempts: results.length,
        failure: null,
        drafts,
      };
    }
  }
}
