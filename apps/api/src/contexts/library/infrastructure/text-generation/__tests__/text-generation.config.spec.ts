import { afterEach, describe, expect, it, vi } from 'vitest';
import { textGenerationConfig } from '../text-generation.config';

describe('textGenerationConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['anthropic', 'gemini'] as const)(
    'TEXT_GENERATION_PROVIDER가 %s이고 TEXT_GENERATION_API_KEY가 있으면 설정을 돌려준다',
    (provider) => {
      vi.stubEnv('TEXT_GENERATION_PROVIDER', provider);
      vi.stubEnv('TEXT_GENERATION_API_KEY', 'test-api-key');

      expect(textGenerationConfig()).toEqual({ provider, apiKey: 'test-api-key' });
    },
  );

  it.each([undefined, '', 'openai'])('TEXT_GENERATION_PROVIDER가 %j이면 거부한다', (value) => {
    vi.stubEnv('TEXT_GENERATION_PROVIDER', value);
    vi.stubEnv('TEXT_GENERATION_API_KEY', 'test-api-key');

    expect(() => textGenerationConfig()).toThrow('TEXT_GENERATION_PROVIDER');
  });

  it.each([undefined, ''])('TEXT_GENERATION_API_KEY가 %j이면 거부한다', (value) => {
    vi.stubEnv('TEXT_GENERATION_PROVIDER', 'anthropic');
    vi.stubEnv('TEXT_GENERATION_API_KEY', value);

    expect(() => textGenerationConfig()).toThrow('TEXT_GENERATION_API_KEY');
  });
});
