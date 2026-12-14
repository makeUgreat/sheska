import { describe, expect, it } from 'vitest';
import { toPostSummarySentences } from '../post-summary.prompt';

describe('toPostSummarySentences', () => {
  it('"다." 뒤의 공백에서 문장을 나눈다', () => {
    const sentences = toPostSummarySentences('첫 문장이다. 둘째 문장이다.');

    expect(sentences).toEqual(['첫 문장이다.', '둘째 문장이다.']);
  });

  it('문장 사이의 줄바꿈도 문장 경계로 본다', () => {
    const sentences = toPostSummarySentences('첫 문장이다.\n\n둘째 문장이다.');

    expect(sentences).toEqual(['첫 문장이다.', '둘째 문장이다.']);
  });

  it('"다."가 아닌 마침표에서는 나누지 않는다', () => {
    const sentences = toPostSummarySentences('Node.js 서버의 CPU가 0.389코어로 줄었다. 끝이다.');

    expect(sentences).toEqual(['Node.js 서버의 CPU가 0.389코어로 줄었다.', '끝이다.']);
  });

  it('"다."로 끝나지 않는 문장은 다음 문장과 한 문장으로 본다', () => {
    const sentences = toPostSummarySentences('첫 문장임. 둘째 문장이다.');

    expect(sentences).toEqual(['첫 문장임. 둘째 문장이다.']);
  });

  it('문장 앞뒤 공백을 지운다', () => {
    const sentences = toPostSummarySentences('  첫 문장이다.  ');

    expect(sentences).toEqual(['첫 문장이다.']);
  });

  it('공백뿐인 글에서는 빈 목록을 돌려준다', () => {
    const sentences = toPostSummarySentences('   ');

    expect(sentences).toEqual([]);
  });
});
