import { describe, expect, it } from 'vitest';
import { extractMarkdownBlocks, markdownToPlainText } from './plain-text';

describe('markdown plain text extraction', () => {
  it('본문에서 코드 블록을 제외한 산문을 공백으로 이어 반환한다', () => {
    const body = ['# 제목', '', '첫 번째 **문단**입니다.', '', '```ts\nconst x = 1;\n```', '', '두 번째 문단입니다.'].join('\n');

    expect(markdownToPlainText(body)).toBe('제목 첫 번째 문단입니다. 두 번째 문단입니다.');
  });

  it('산문이 없고 코드 블록만 있으면 코드 내용을 반환한다', () => {
    const body = '```ts\nconst answer = 42;\n```';

    expect(markdownToPlainText(body)).toBe('const answer = 42;');
  });

  it('Obsidian wiki link의 표시 라벨을 텍스트로 추출한다', () => {
    const body = '[[target-note|표시 이름]]을 참고한다.';

    expect(markdownToPlainText(body)).toBe('표시 이름을 참고한다.');
  });

  it('블록 단위로 공백을 정리한 텍스트 배열을 반환한다', () => {
    const body = ['## 소제목', '', '문단 1', '', '- 항목 A', '- 항목 B'].join('\n');

    expect(extractMarkdownBlocks(body)).toEqual(['소제목', '문단 1', '항목 A항목 B']);
  });
});
