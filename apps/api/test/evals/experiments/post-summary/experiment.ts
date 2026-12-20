import { DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT } from '@contexts/library/application/use-cases/post-summary/generate-informative-post-summary.prompt';
import { TextAnthropicGenerator } from '@contexts/library/infrastructure/text-generation/anthropic/text.anthropic.generator';
import { POST_SUMMARY_GENERATOR_OPTIONS } from '@contexts/library/library.module';
import { readAnthropicApiKey } from '../../support/anthropic.connection';
import { type PhoenixExperiment } from '../../support/phoenix.runner';
import { buildPostSummaryTask } from './task';

const PROMPT = DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT;
const GENERATOR_OPTIONS = POST_SUMMARY_GENERATOR_OPTIONS.anthropic;

export function buildPostSummaryExperiment(): PhoenixExperiment {
  const apiKey = readAnthropicApiKey();

  return {
    datasetName: 'post-summary-error-analysis',
    name: `generate-post-summary ${GENERATOR_OPTIONS.model} ${GENERATOR_OPTIONS.effort}`,
    metadata: { prompt: PROMPT, generator: GENERATOR_OPTIONS },
    run: buildPostSummaryTask({
      prompt: PROMPT,
      // runExperiment replaces the global tracer provider, and the SDK keeps the tracer it saw when the client was made
      createGenerator: () => new TextAnthropicGenerator({ apiKey }, GENERATOR_OPTIONS),
    }),
  };
}
