import { type TextGenerationRequest } from '@contexts/library/application/ports';
import { type PostSummaryPrompt } from './post-summary.prompt';

const DEFAULT_INDICATIVE_POST_SUMMARY_INSTRUCTIONS = `다음 글을 열어 볼지 고르는 사람에게 이 글이 어떤 글인지 소개해 줘.
- 읽는 사람은 글 목록에서 이 소개만 보고 글을 열지 고른다.
- 본문의 전개 순서나 다루는 항목을 차례로 옮기지 않는다. "~하는 과정을 따라간다"처럼 글이 하는 일을 쓰지 말고, 이 글이 어떤 문제를 왜 붙잡는지, 무엇을 말하려는 글인지를 쓴다.
- 어떤 독자에게 맞는 글인지 쓰지 않는다. 글을 추천하거나 평가하지 않는다.
- 결론과 결과 수치는 밝히지 않는다.
- 200~280자로 쓴다. 280자를 넘기지 않는다.
- "이 글은 ~"처럼 글을 소개하는 말투로 써도 된다. 문장 끝은 "~다"로 맞춘다.
- 원문에 없는 내용을 넣지 않는다.
`;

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
