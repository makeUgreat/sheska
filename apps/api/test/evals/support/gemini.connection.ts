import { z } from 'zod';

const geminiEnvSchema = z.object({
  EVAL_GEMINI_API_KEY: z.string().min(1),
});

export function readGeminiApiKey(): string {
  return geminiEnvSchema.parse(process.env).EVAL_GEMINI_API_KEY;
}
