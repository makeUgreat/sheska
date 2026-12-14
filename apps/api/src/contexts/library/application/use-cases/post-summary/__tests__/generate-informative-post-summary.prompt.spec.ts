import { describe, expect, it } from 'vitest';
import { type GuardrailsRejection } from '@kernels/application';
import { DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT, toInformativePostSummaryRequest } from '../generate-informative-post-summary.prompt';
import { type PostSummaryDraft } from '../post-summary.prompt';

describe('toInformativePostSummaryRequest', () => {
  it('본문을 그대로 user 메시지 하나로 보낸다', () => {
    const request = toInformativePostSummaryRequest('# 제목\n본문', DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT, []);

    expect(request.input).toEqual([{ role: 'user', content: '# 제목\n본문' }]);
  });

  it('받은 프롬프트의 지침과 출력 토큰 상한을 그대로 쓴다', () => {
    const request = toInformativePostSummaryRequest('본문', { instructions: '<role>다른 지침</role>', maxOutputTokens: 512 }, []);

    expect(request).toMatchObject({ instructions: '<role>다른 지침</role>', maxOutputTokens: 512 });
  });

  it('거절된 답마다 그 답과 거절 사유를 이어 붙여 다시 요청한다', () => {
    const rejected = [
      rejection('하나다. 둘이다. 셋이다. 넷이다. 다섯이다.', 'sentence-count', '5문장'),
      rejection('**굵다**.', 'no-markup', '1번 문장: bold'),
    ];

    const request = toInformativePostSummaryRequest('본문', DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT, rejected);

    expect(request.input).toEqual([
      { role: 'user', content: '본문' },
      { role: 'assistant', content: '하나다. 둘이다. 셋이다. 넷이다. 다섯이다.' },
      { role: 'user', content: expect.stringContaining('<violation>5문장</violation>') as string },
      { role: 'assistant', content: '**굵다**.' },
      { role: 'user', content: expect.stringContaining('<violation>1번 문장: bold</violation>') as string },
    ]);
  });

  it('거절된 답이 비어 있으면 그 답은 빼고 거절 사유만 이어 붙인다', () => {
    const request = toInformativePostSummaryRequest('본문', DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT, [
      rejection('  ', 'sentence-count', '0문장'),
    ]);

    expect(request.input).toEqual([
      { role: 'user', content: '본문' },
      { role: 'user', content: expect.stringContaining('<violation>0문장</violation>') as string },
    ]);
  });
});

function rejection(text: string, gate: string, explanation: string): GuardrailsRejection<PostSummaryDraft> {
  return {
    output: { text, model: 'claude-haiku-5-5', finishReason: 'completed', sentences: [] },
    failure: { gate, explanation },
  };
}
