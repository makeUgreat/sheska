import { type TextGenerationRequest } from '@contexts/library/application/ports';
import { type PostSummaryPrompt } from './post-summary.prompt';

const DEFAULT_INDICATIVE_POST_SUMMARY_INSTRUCTIONS = `다음 글이 무엇에 관한 글인지 요약해줘.
- 해당 글은 안내형 성격의 요약이다.
- 읽는 사람은 글 목록에서 이 문장만 보고 글을 열지 고른다.
- 글이 다루는 대상과 문제를 담는다. 결론과 결과 수치는 담지 않는다.
- 원문에 없는 내용을 넣지 않는다.
- 한국어 평서문("~다")으로 쓴다.`;

export const DEFAULT_INDICATIVE_POST_SUMMARY_PROMPT: PostSummaryPrompt = {
  instructions: DEFAULT_INDICATIVE_POST_SUMMARY_INSTRUCTIONS,
  maxOutputTokens: 8_192,
};

export function toIndicativePostSummaryRequest(body: string, prompt: PostSummaryPrompt): TextGenerationRequest {
  return {
    instructions: prompt.instructions,
    input: [{ role: 'user', content: body }],
    maxOutputTokens: prompt.maxOutputTokens,
  };
}
