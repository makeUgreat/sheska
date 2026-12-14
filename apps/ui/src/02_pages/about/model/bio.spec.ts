import { describe, expect, it } from 'vitest';
import { toBioParagraphs } from './bio';

describe('toBioParagraphs', () => {
  it('빈 줄로 문단을 나눈다', () => {
    expect(toBioParagraphs('첫 문단\n\n둘째 문단')).toEqual([[{ text: '첫 문단', strong: false }], [{ text: '둘째 문단', strong: false }]]);
  });

  it('공백만 있는 줄과 여러 빈 줄도 문단 하나의 경계로 본다', () => {
    expect(toBioParagraphs('첫 문단\n  \n\n\n둘째 문단')).toHaveLength(2);
  });

  it('한 줄 바꿈은 문단 안에 그대로 둔다', () => {
    expect(toBioParagraphs('첫 줄\n둘째 줄')).toEqual([[{ text: '첫 줄\n둘째 줄', strong: false }]]);
  });

  it('**로 감싼 글자를 굵은 조각으로 나눈다', () => {
    expect(toBioParagraphs('기준은 **의존성 관리**와 **도메인 모델**입니다.')).toEqual([
      [
        { text: '기준은 ', strong: false },
        { text: '의존성 관리', strong: true },
        { text: '와 ', strong: false },
        { text: '도메인 모델', strong: true },
        { text: '입니다.', strong: false },
      ],
    ]);
  });

  it('닫히지 않은 **는 글자 그대로 둔다', () => {
    expect(toBioParagraphs('**닫히지 않음')).toEqual([[{ text: '**닫히지 않음', strong: false }]]);
  });

  it('문단 앞뒤의 빈 줄은 문단을 만들지 않는다', () => {
    expect(toBioParagraphs('\n\n소개\n\n')).toEqual([[{ text: '소개', strong: false }]]);
  });
});
