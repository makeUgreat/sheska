import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { type PluggableList } from 'unified';
import { remarkBlockAnchor } from './remark-block-anchor';
import { remarkCallout } from './remark-callout';
import { remarkDisplayMath } from './remark-display-math';
import { remarkListIndent } from './remark-list-indent';
import { remarkTableEnd } from './remark-table-end';
import { remarkWikiLink } from './remark-wiki-link';

/**
 * Vault 본문은 GFM 위에 Obsidian 확장을 얹은 문법이다. Obsidian은 `$`와 `$$`로 감싼 글자를 LaTeX 수식으로 그린다.
 * `~` 하나는 취소선이 아니다. 켜 두면 `1~2장 그리고 3~4장`의 `~2장 그리고 3~`가 지워진 글자로 보인다.
 * Wiki link는 같은 본문 block 참조를 판정하려고 block anchor가 모두 정해진 뒤에 돈다.
 */
export const OBSIDIAN_SYNTAX: PluggableList = [
  remarkListIndent,
  [remarkGfm, { singleTilde: false }],
  remarkTableEnd,
  remarkMath,
  remarkDisplayMath,
  remarkCallout,
  remarkBlockAnchor,
  remarkWikiLink,
  remarkBreaks,
];

export { blockAnchorId } from './remark-block-anchor';
export { CALLOUT_ELEMENT, CALLOUT_TITLE_ELEMENT } from './remark-callout';
export { WIKI_LINK_ELEMENT } from './remark-wiki-link';
