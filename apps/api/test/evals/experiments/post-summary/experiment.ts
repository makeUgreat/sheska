import { DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT } from '@contexts/library/application/use-cases/post-summary/generate-informative-post-summary.prompt';
import { type TextGenerationConfig } from '@contexts/library/infrastructure/text-generation/text-generation.config';
import { createTextGenerator } from '@contexts/library/infrastructure/text-generation/text-generator.factory';
import { POST_SUMMARY_GENERATOR_OPTIONS } from '@contexts/library/library.module';
import { readAnthropicApiKey } from '../../support/anthropic.connection';
import { readGeminiApiKey } from '../../support/gemini.connection';
import { type PhoenixExperiment } from '../../support/phoenix.runner';
import { buildPostSummaryTask } from './task';

const PROMPT = DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT;

export function buildPostSummaryExperiment(provider: TextGenerationConfig['provider']): PhoenixExperiment {
  const config = readGeneratorConfig(provider);
  const generatorOptions = POST_SUMMARY_GENERATOR_OPTIONS[provider];

  return {
    datasetName: 'post-summary-error-analysis',
    name: formatExperimentName(provider),
    metadata: { prompt: PROMPT, provider, generator: generatorOptions },
    run: buildPostSummaryTask({
      prompt: PROMPT,
      // runExperiment replaces the global tracer provider, and the SDK keeps the tracer it saw when the client was made
      createGenerator: () => createTextGenerator(config, POST_SUMMARY_GENERATOR_OPTIONS),
    }),
  };
}

function readGeneratorConfig(provider: TextGenerationConfig['provider']): TextGenerationConfig {
  switch (provider) {
    case 'anthropic':
      return { provider, apiKey: readAnthropicApiKey() };
    case 'gemini':
      return { provider, apiKey: readGeminiApiKey() };
  }
}

function formatExperimentName(provider: TextGenerationConfig['provider']): string {
  switch (provider) {
    case 'anthropic': {
      const { model, effort } = POST_SUMMARY_GENERATOR_OPTIONS.anthropic;

      return `generate-post-summary ${model} ${effort}`;
    }
    case 'gemini': {
      const { model, thinkingLevel } = POST_SUMMARY_GENERATOR_OPTIONS.gemini;

      return `generate-post-summary ${model} ${thinkingLevel}`;
    }
  }
}
