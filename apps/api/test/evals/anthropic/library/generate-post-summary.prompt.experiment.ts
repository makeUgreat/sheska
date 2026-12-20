import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import { runExperiment } from '@arizeai/phoenix-client/experiments';
import { z } from 'zod';
import { callContext } from '@core/call-context';
import { type TextGenerator } from '@contexts/library/application/ports';
import { DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT } from '@contexts/library/application/use-cases/post-summary/generate-informative-post-summary.prompt';
import { type PostSummaryPrompt } from '@contexts/library/application/use-cases/post-summary/post-summary.prompt';
import { GenerateInformativePostSummaryUseCase } from '@contexts/library/application/use-cases/post-summary/generate-informative-post-summary.use-case';
import {
  TextAnthropicGenerator,
  type TextAnthropicGeneratorOptions,
} from '@contexts/library/infrastructure/text-generation/anthropic/text.anthropic.generator';
import { POST_SUMMARY_GENERATOR_OPTIONS } from '@contexts/library/library.module';
import { createPhoenixClient, toExperimentMetadata } from '../../support/phoenix.connection';
import { readAnthropicApiKey } from '../support/anthropic.connection';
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
  instructions: z.string().min(1).optional(),
  effort: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).optional(),
  'max-output-tokens': z.coerce.number().int().positive().optional(),
  name: z.string().min(1).optional(),
});

type ExperimentArgs = z.infer<typeof argsSchema>;

interface ExperimentSettings {
  readonly name: string;
  readonly prompt: PostSummaryPrompt;
  readonly generator: TextAnthropicGeneratorOptions;
  readonly instructionsFile: string | null;
}

const exampleInputSchema = z.object({ body: z.string() });

void main();

async function main(): Promise<void> {
  const args = argsSchema.parse(
    parseArgs({
      options: {
        'dry-run': { type: 'string' },
        repetitions: { type: 'string' },
        split: { type: 'string' },
        instructions: { type: 'string' },
        effort: { type: 'string' },
        'max-output-tokens': { type: 'string' },
        name: { type: 'string' },
      },
    }).values,
  );
  const apiKey = readAnthropicApiKey();
  const settings = toSettings(args);

  await runExperiment({
    client: createPhoenixClient(),
    dataset: { datasetName: DATASET_NAME, splits: args.split ? [args.split] : undefined },
    experimentName: args.split ? `${settings.name} [${args.split}]` : settings.name,
    experimentMetadata: {
      prompt: settings.prompt,
      generator: settings.generator,
      instructionsFile: settings.instructionsFile,
      ...toExperimentMetadata(),
    },
    concurrency: 4,
    dryRun: args['dry-run'] ?? false,
    repetitions: args.repetitions,
    task: async (example) => {
      const { body } = exampleInputSchema.parse(example.input);
      // runExperiment replaces the global tracer provider, and the SDK keeps the tracer it saw when the client was made
      const generator = new TextAnthropicGenerator({ apiKey }, settings.generator);

      return summarize(generator, body, settings.prompt);
    },
  });
}

function toSettings(args: ExperimentArgs): ExperimentSettings {
  const prompt: PostSummaryPrompt = {
    instructions: args.instructions
      ? readFileSync(args.instructions, 'utf8').trimEnd()
      : DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT.instructions,
    maxOutputTokens: args['max-output-tokens'] ?? DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT.maxOutputTokens,
  };
  const generator: TextAnthropicGeneratorOptions = {
    ...POST_SUMMARY_GENERATOR_OPTIONS.anthropic,
    effort: args.effort ?? POST_SUMMARY_GENERATOR_OPTIONS.anthropic.effort,
  };
  const instructionsName = args.instructions ? basename(args.instructions) : '운영 지침';

  return {
    name: args.name ?? `generate-post-summary ${generator.effort} ${prompt.maxOutputTokens} ${instructionsName}`,
    prompt,
    generator,
    instructionsFile: args.instructions ?? null,
  };
}

async function summarize(generator: TextGenerator, body: string, prompt: PostSummaryPrompt) {
  const recorder = new RecordingTextGenerator(generator);
  const summaries = new CapturingPostSummaryRepository();
  const useCase = new GenerateInformativePostSummaryUseCase(new ExamplePostQuery(body), summaries, recorder, prompt, new SilentLogger());

  const result = await useCase.execute({ postId: EXAMPLE_POST_ID }, callContext({ deadlineMs: 90_000, maxRetries: 0 }));

  const last = recorder.results.at(-1);
  const drafts = recorder.results.map(({ text }) => text);
  if (result.kind === 'skipped') throw new Error(`GenerateInformativePostSummaryUseCase skipped the example: ${result.reason}`);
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
  if (saved?.kind !== 'completed') throw new Error('GenerateInformativePostSummaryUseCase did not save a completed summary');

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
