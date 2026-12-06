import { type RootContent } from 'mdast';
import { toString } from 'mdast-util-to-string';
import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../markdown-plugins';

function blocksOf(children: RootContent[]): { type: string; text: string }[] {
  return children.map((child) => ({ type: child.type, text: toString(child) }));
}

const TABLE = ['| 축 | 예 |', '| --- | --- |', '| Product | Nginx |'];

describe('remarkTableEnd', () => {
  it('`|`가 없는 줄에서 표를 끝내고 그 줄부터 문단으로 둔다', () => {
    const tree = parseMarkdown([...TABLE, '같은 Agent라도 `Product`가 다르다.'].join('\n'));

    expect(blocksOf(tree.children)).toEqual([
      { type: 'table', text: '축예ProductNginx' },
      { type: 'paragraph', text: '같은 Agent라도 Product가 다르다.' },
    ]);
    expect(tree.children[1].type === 'paragraph' && tree.children[1].children.some((child) => child.type === 'inlineCode')).toBe(true);
  });

  it('`|`가 있는 줄은 표의 행으로 남긴다', () => {
    const tree = parseMarkdown([...TABLE, 'Transport | Agent API'].join('\n'));

    expect(blocksOf(tree.children)).toEqual([{ type: 'table', text: '축예ProductNginxTransportAgent API' }]);
  });

  it('escape한 `|`만 있는 줄은 표를 끝낸다', () => {
    const tree = parseMarkdown([...TABLE, 'a \\| b'].join('\n'));

    expect(blocksOf(tree.children)).toEqual([
      { type: 'table', text: '축예ProductNginx' },
      { type: 'paragraph', text: 'a | b' },
    ]);
  });

  it('표를 끝낸 줄 뒤의 줄은 모두 같은 문단에 이어 붙인다', () => {
    const tree = parseMarkdown([...TABLE, '첫 줄', '| 둘째 | 줄 |'].join('\n'));

    expect(blocksOf(tree.children)).toEqual([
      { type: 'table', text: '축예ProductNginx' },
      { type: 'paragraph', text: '첫 줄둘째 | 줄' },
    ]);
  });

  it('인용 안의 표도 `|`가 없는 줄에서 끝낸다', () => {
    const body = [...TABLE, '표 아래 문장'].map((line) => `> ${line}`).join('\n');
    const [quote] = parseMarkdown(body).children;

    expect(quote.type === 'blockquote' && blocksOf(quote.children)).toEqual([
      { type: 'table', text: '축예ProductNginx' },
      { type: 'paragraph', text: '표 아래 문장' },
    ]);
  });

  it('잘라 낸 표의 끝 위치는 남은 마지막 행에서 끝난다', () => {
    const [table] = parseMarkdown([...TABLE, '표 아래 문장'].join('\n')).children;

    expect(table.type === 'table' && table.position?.end.line).toBe(3);
  });
});
