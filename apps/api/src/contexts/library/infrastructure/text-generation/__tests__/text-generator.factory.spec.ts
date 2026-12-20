import { describe, expect, it } from 'vitest';
import { TextAnthropicGenerator } from '../anthropic/text.anthropic.generator';
import { TextGeminiGenerator } from '../gemini/text.gemini.generator';
import { createTextGenerator, type TextGeneratorOptionsByProvider } from '../text-generator.factory';

const OPTIONS: TextGeneratorOptionsByProvider = {
  anthropic: { model: 'claude-haiku-5-5', effort: 'medium' },
  gemini: { model: 'gemini-4-hydrogen', thinkingLevel: 'medium' },
};

describe('createTextGenerator', () => {
  it('anthropic 설정이면 TextAnthropicGenerator를 만든다', () => {
    const generator = createTextGenerator({ provider: 'anthropic', apiKey: 'sk-ant-test' }, OPTIONS);

    expect(generator).toBeInstanceOf(TextAnthropicGenerator);
  });

  it('gemini 설정이면 TextGeminiGenerator를 만든다', () => {
    const generator = createTextGenerator({ provider: 'gemini', apiKey: 'gemini-test' }, OPTIONS);

    expect(generator).toBeInstanceOf(TextGeminiGenerator);
  });
});
