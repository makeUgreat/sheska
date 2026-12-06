import { type Element, type ElementContent, type Root, type RootContent } from 'hast';

export const FOOTNOTE_MARK_ELEMENT = 'footnote-mark';

function isElement(node: RootContent | ElementContent): node is Element {
  return node.type === 'element';
}

function isFootnotes(node: RootContent): node is Element {
  return isElement(node) && node.properties.dataFootnotes !== undefined;
}

function isBackLink(node: ElementContent) {
  return isElement(node) && node.properties.dataFootnoteBackref !== undefined;
}

function withoutBackLinksAndIds(nodes: ElementContent[]): ElementContent[] {
  return nodes
    .filter((node) => !isBackLink(node))
    .map((node) => {
      if (!isElement(node)) return structuredClone(node);

      const properties = { ...node.properties };
      delete properties.id;

      return { ...node, properties, children: withoutBackLinksAndIds(node.children) };
    });
}

function readNotes(tree: Root): Map<string, ElementContent[]> {
  const notes = new Map<string, ElementContent[]>();
  const items = tree.children
    .filter(isFootnotes)
    .flatMap((section) => section.children.filter(isElement).filter((child) => child.tagName === 'ol'))
    .flatMap((list) => list.children.filter(isElement));

  for (const item of items) notes.set(`#${String(item.properties.id)}`, withoutBackLinksAndIds(item.children));

  return notes;
}

function refInside(node: ElementContent): Element | null {
  if (!isElement(node) || node.tagName !== 'sup') return null;

  const link = node.children.find(isElement);
  return link?.properties.dataFootnoteRef ? link : null;
}

function markRefs(nodes: RootContent[], notes: Map<string, ElementContent[]>): RootContent[] {
  return nodes.map((node) => {
    if (!isElement(node)) return node;

    const ref = refInside(node);
    if (!ref) {
      node.children = markRefs(node.children, notes) as ElementContent[];
      return node;
    }

    const href = String(ref.properties.href);
    const label = ref.children.map((child) => (child.type === 'text' ? child.value : '')).join('');

    return {
      type: 'element',
      tagName: FOOTNOTE_MARK_ELEMENT,
      properties: { href, id: ref.properties.id, label },
      children: notes.get(href) ?? [],
    };
  });
}

export function rehypeFootnoteMark() {
  return (tree: Root) => {
    tree.children = markRefs(tree.children, readNotes(tree));
  };
}
