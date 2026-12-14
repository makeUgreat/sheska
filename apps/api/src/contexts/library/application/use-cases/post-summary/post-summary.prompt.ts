import { type TextGenerationResult } from '@contexts/library/application/ports';

export interface PostSummaryPrompt {
  readonly instructions: string;
  readonly maxOutputTokens: number;
}

export interface PostSummaryDraft extends TextGenerationResult {
  readonly sentences: readonly string[];
}

const SENTENCE_BOUNDARY = /(?<=다\.)\s+/;

export function toPostSummarySentences(text: string): string[] {
  return text
    .split(SENTENCE_BOUNDARY)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

export function toPostSummaryDraft(result: TextGenerationResult): PostSummaryDraft {
  return { ...result, sentences: toPostSummarySentences(result.text) };
}
