import { toString } from 'mdast-util-to-string';
import { parseMarkdown } from './markdown-plugins';

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function extractMarkdownBlocks(body: string): string[] {
  const blocks: string[] = [];

  for (const node of parseMarkdown(body).children) {
    const text = collapseWhitespace(toString(node));
    if (text) blocks.push(text);
  }

  return blocks;
}

export function markdownToPlainText(body: string): string {
  const prose: string[] = [];
  const all: string[] = [];

  for (const node of parseMarkdown(body).children) {
    const text = collapseWhitespace(toString(node));
    if (!text) continue;

    all.push(text);
    if (node.type !== 'code') prose.push(text);
  }

  return (prose.length > 0 ? prose : all).join(' ');
}
