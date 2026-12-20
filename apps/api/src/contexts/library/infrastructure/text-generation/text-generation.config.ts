import { type ConfigType, registerAs } from '@nestjs/config';
import { z } from 'zod';
import { withFileSecrets } from '@kernels/infrastructure';

const textGenerationEnvSchema = z.object({
  /** 텍스트 생성에 쓸 LLM 제공자다. `anthropic` 또는 `gemini`를 받는다. */
  TEXT_GENERATION_PROVIDER: z.enum(['anthropic', 'gemini']),
  /** 선택한 텍스트 생성 제공자의 API 키다. 비밀값이며 `_FILE`로도 받는다. */
  TEXT_GENERATION_API_KEY: z.string().min(1),
});

export const textGenerationConfig = registerAs('textGeneration', () => {
  const result = textGenerationEnvSchema.safeParse(withFileSecrets(process.env, ['TEXT_GENERATION_API_KEY']));
  if (!result.success) {
    throw new Error(`Invalid text generation configuration.\n${z.prettifyError(result.error)}`);
  }

  return {
    provider: result.data.TEXT_GENERATION_PROVIDER,
    apiKey: result.data.TEXT_GENERATION_API_KEY,
  };
});

export type TextGenerationConfig = ConfigType<typeof textGenerationConfig>;
