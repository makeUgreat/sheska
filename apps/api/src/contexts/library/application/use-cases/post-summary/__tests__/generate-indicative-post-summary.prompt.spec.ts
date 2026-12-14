import { describe, expect, it } from 'vitest';
import { toIndicativePostSummaryRequest } from '../generate-indicative-post-summary.prompt';

describe('toIndicativePostSummaryRequest', () => {
  it('받은 프롬프트의 지침과 출력 토큰 상한으로 본문을 user 메시지 하나로 보낸다', () => {
    const request = toIndicativePostSummaryRequest('# 제목\n본문', { instructions: '<role>안내 도구</role>', maxOutputTokens: 512 });

    expect(request).toEqual({
      instructions: '<role>안내 도구</role>',
      input: [{ role: 'user', content: '# 제목\n본문' }],
      maxOutputTokens: 512,
    });
  });
});
