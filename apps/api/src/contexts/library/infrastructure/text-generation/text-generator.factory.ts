import { type TextGenerator } from '@contexts/library/application/ports';
import { TextAnthropicGenerator, type TextAnthropicGeneratorOptions } from './anthropic/text.anthropic.generator';
import { TextGeminiGenerator, type TextGeminiGeneratorOptions } from './gemini/text.gemini.generator';
import { type TextGenerationConfig } from './text-generation.config';

export interface TextGeneratorOptionsByProvider {
  readonly anthropic: TextAnthropicGeneratorOptions;
  readonly gemini: TextGeminiGeneratorOptions;
}

export function createTextGenerator(config: TextGenerationConfig, options: TextGeneratorOptionsByProvider): TextGenerator {
  switch (config.provider) {
    case 'anthropic':
      return new TextAnthropicGenerator(config, options.anthropic);
    case 'gemini':
      return new TextGeminiGenerator(config, options.gemini);
  }
}
