import { type Break, type Html, type Root, type RootContent } from 'mdast';

const HTML_BREAK_ONLY = /^\s*(?:<br\s*\/?>\s*)+$/i;
const HTML_BREAK_TAG = /<br\s*\/?>/gi;

type MarkdownParent = { children: RootContent[] };

function isHtmlBreak(node: RootContent): node is Html {
  return node.type === 'html' && HTML_BREAK_ONLY.test(node.value);
}

function toBreaks(node: Html): Break[] {
  const count = node.value.match(HTML_BREAK_TAG)?.length ?? 0;
  return Array.from({ length: count }, (): Break => ({ type: 'break' }));
}

function replaceHtmlBreaks(parent: MarkdownParent) {
  parent.children = parent.children.flatMap<RootContent>((child) => {
    if (isHtmlBreak(child)) return toBreaks(child);
    if ('children' in child) replaceHtmlBreaks(child);
    return child;
  });
}

export function remarkHtmlBreak() {
  return (tree: Root) => replaceHtmlBreaks(tree);
}
