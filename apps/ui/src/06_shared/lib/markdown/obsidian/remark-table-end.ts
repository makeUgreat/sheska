import { type Paragraph, type PhrasingContent, type Root, type RootContent, type TableRow, type Text } from 'mdast';
import { type Processor } from 'unified';

const UNESCAPED_PIPE = /(?<!\\)\|/;

function textOf(value: string): Text {
  return { type: 'text', value };
}

function rowContent(row: TableRow): PhrasingContent[] {
  return row.children.flatMap((cell, index) => (index === 0 ? cell.children : [textOf(' | '), ...cell.children]));
}

function paragraphOf(rows: TableRow[]): Paragraph {
  const children = rows.flatMap((row, index) => (index === 0 ? rowContent(row) : [textOf('\n'), ...rowContent(row)]));
  const start = rows[0].position?.start;
  const end = rows.at(-1)?.position?.end;

  return { type: 'paragraph', children, position: start && end ? { start, end } : undefined };
}

type MarkdownParent = { children: RootContent[] };

function endTables(parent: MarkdownParent, lines: string[]) {
  const hasPipe = (row: TableRow) => {
    const line = row.position?.start.line;
    return line === undefined || UNESCAPED_PIPE.test(lines[line - 1] ?? '');
  };

  parent.children = parent.children.flatMap<RootContent>((child) => {
    if ('children' in child) endTables(child, lines);
    if (child.type !== 'table') return [child];

    const end = child.children.findIndex((row, index) => index > 0 && !hasPipe(row));
    if (end === -1) return [child];

    const rest = child.children.splice(end);
    const lastEnd = child.children.at(-1)?.position?.end;
    if (child.position && lastEnd) child.position = { ...child.position, end: lastEnd };

    return [child, paragraphOf(rest)];
  });
}

export function remarkTableEnd(this: Processor) {
  const parse = this.parser;
  if (!parse) return;

  this.parser = (document, file) => {
    const tree = parse(document, file) as Root;
    endTables(tree, document.split('\n'));

    return tree;
  };
}
