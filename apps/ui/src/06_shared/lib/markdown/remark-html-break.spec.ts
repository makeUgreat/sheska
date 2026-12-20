import { type Root, type RootContent } from 'mdast';
import { describe, expect, it } from 'vitest';
import { parseMarkdown } from './markdown-plugins';

function collect(node: Root | RootContent, type: string): RootContent[] {
  const own = node.type === type ? [node as RootContent] : [];
  const children: RootContent[] = 'children' in node ? node.children : [];
  return [...own, ...children.flatMap((child) => collect(child, type))];
}

describe('remarkHtmlBreak', () => {
  it('표 셀 안의 <br>을 break 노드로 바꾼다', () => {
    const body = ['| 축 | 결정 |', '| --- | --- |', '| **목적** | 첫 줄<br>둘째 줄<br>- 항목 |'].join('\n');

    const tree = parseMarkdown(body);
    const [table] = tree.children;

    expect(table.type === 'table' && collect(table, 'break')).toHaveLength(2);
    expect(collect(tree, 'html')).toEqual([]);
  });

  it('<br/>, <br />, 대문자 <BR>도 break 노드로 바꾼다', () => {
    const tree = parseMarkdown('하나<br/>둘<br />셋<BR>넷');

    expect(collect(tree, 'break')).toHaveLength(3);
    expect(collect(tree, 'html')).toEqual([]);
  });

  it('단독 줄에 연속으로 적은 <br>을 개수만큼 break 노드로 바꾼다', () => {
    const tree = parseMarkdown(['첫 문단', '', '<br>', '<br />', '', '둘째 문단'].join('\n'));

    expect(collect(tree, 'break')).toHaveLength(2);
    expect(collect(tree, 'html')).toEqual([]);
  });

  it('다른 HTML 태그와 속성이 붙은 <br>은 바꾸지 않는다', () => {
    const tree = parseMarkdown('<span>본문</span>과 <br class="gap">는 그대로 둔다');

    expect(collect(tree, 'break')).toEqual([]);
    expect(collect(tree, 'html').map((node) => (node.type === 'html' ? node.value : ''))).toEqual([
      '<span>',
      '</span>',
      '<br class="gap">',
    ]);
  });

  it('inline code, code fence, escape한 \\<br>은 바꾸지 않는다', () => {
    const body = ['`<br>`과 \\<br>', '', '```html', '<br>', '```'].join('\n');

    const tree = parseMarkdown(body);

    expect(collect(tree, 'break')).toEqual([]);
  });
});
