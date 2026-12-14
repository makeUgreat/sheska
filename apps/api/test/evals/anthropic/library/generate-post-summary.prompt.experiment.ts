import { parseArgs } from 'node:util';
import { runExperiment } from '@arizeai/phoenix-client/experiments';
import { z } from 'zod';
import { callContext } from '@core/call-context';
import { type TextGenerator } from '@contexts/library/application/ports';
import {
  type PostSummaryPrompt,
  toPostSummaryRequest,
} from '@contexts/library/application/use-cases/post-summary/generate-post-summary.prompt';
import { GeneratePostSummaryUseCase } from '@contexts/library/application/use-cases/post-summary/generate-post-summary.use-case';
import { TextAnthropicGenerator } from '@contexts/library/infrastructure/text-generation/anthropic/text.anthropic.generator';
import { createPhoenixClient, toExperimentMetadata } from '../../support/phoenix.connection';
import { readAnthropicApiKey } from '../support/anthropic.connection';
import { readGeneratePostSummaryExperimentSettings } from '../support/generate-post-summary.prompt.settings';
import {
  CapturingPostSummaryRepository,
  EXAMPLE_POST_ID,
  ExamplePostQuery,
  RecordingTextGenerator,
  SilentLogger,
} from '../support/generate-post-summary.use-case.fakes';

const DATASET_NAME = 'post-summary-error-analysis';

const argsSchema = z.object({
  'dry-run': z.coerce.number().int().positive().optional(),
  repetitions: z.coerce.number().int().positive().default(1),
  split: z.string().min(1).optional(),
  guardrails: z.boolean().default(false),
});

const exampleInputSchema = z.object({ body: z.string() });

void main();

async function main(): Promise<void> {
  const args = argsSchema.parse(
    parseArgs({
      options: {
        'dry-run': { type: 'string' },
        repetitions: { type: 'string' },
        split: { type: 'string' },
        guardrails: { type: 'boolean' },
      },
    }).values,
  );
  const apiKey = readAnthropicApiKey();
  const settings = readGeneratePostSummaryExperimentSettings();

  await runExperiment({
    client: createPhoenixClient(),
    dataset: { datasetName: DATASET_NAME, splits: args.split ? [args.split] : undefined },
    experimentName: args.split ? `${settings.name} [${args.split}]` : settings.name,
    experimentMetadata: {
      prompt: settings.prompt,
      generator: settings.generator,
      instructionsFile: settings.instructionsFile,
      guardrails: args.guardrails ? 'GeneratePostSummaryUseCase' : null,
      ...toExperimentMetadata(),
    },
    concurrency: 4,
    dryRun: args['dry-run'] ?? false,
    repetitions: args.repetitions,
    task: async (example) => {
      const { body } = exampleInputSchema.parse(example.input);
      // runExperiment replaces the global tracer provider, and the SDK keeps the tracer it saw when the client was made
      const generator = new TextAnthropicGenerator({ apiKey }, settings.generator);

      if (args.guardrails) return summarizeWithUseCase(generator, body, settings.prompt);

      const result = await generator.generate(
        toPostSummaryRequest(body, settings.prompt, []),
        callContext({ deadlineMs: 90_000, maxRetries: 0 }),
      );

      return { text: result.text, finishReason: result.finishReason, model: result.model };
    },
  });
}

async function summarizeWithUseCase(generator: TextGenerator, body: string, prompt: PostSummaryPrompt) {
  const recorder = new RecordingTextGenerator(generator);
  const summaries = new CapturingPostSummaryRepository();
  const useCase = new GeneratePostSummaryUseCase(new ExamplePostQuery(body), summaries, recorder, prompt, new SilentLogger());

  const result = await useCase.execute({ postId: EXAMPLE_POST_ID }, callContext({ deadlineMs: 90_000, maxRetries: 0 }));

  const last = recorder.results.at(-1);
  const drafts = recorder.results.map(({ text }) => text);
  if (result.kind === 'skipped') throw new Error(`GeneratePostSummaryUseCase skipped the example: ${result.reason}`);
  if (result.kind === 'failed') {
    const { failure } = result;

    return {
      text: '',
      finishReason: last?.finishReason,
      model: last?.model,
      outcome: failure.reason,
      attempts: recorder.results.length,
      failure: failure.reason === 'rejected' ? { gate: failure.gate, explanation: failure.explanation } : null,
      drafts,
    };
  }

  const saved = summaries.saved?.getProps().outcome;
  if (saved?.kind !== 'completed') throw new Error('GeneratePostSummaryUseCase did not save a completed summary');

  const { sentences, model } = saved;
  const text = sentences.join(' ');

  return {
    text,
    finishReason: last?.finishReason,
    model,
    outcome: 'accepted',
    attempts: recorder.results.length,
    failure: null,
    drafts,
  };
}
