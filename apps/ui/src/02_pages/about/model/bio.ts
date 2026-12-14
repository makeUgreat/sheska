export interface BioRun {
  text: string;
  strong: boolean;
}

const PARAGRAPH_BREAK = /\n\s*\n/;

const STRONG = /\*\*(.+?)\*\*/;

export function toBioParagraphs(bio: string): BioRun[][] {
  return bio
    .split(PARAGRAPH_BREAK)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
    .map(toRuns);
}

function toRuns(paragraph: string): BioRun[] {
  return paragraph
    .split(STRONG)
    .map((text, index) => ({ text, strong: index % 2 === 1 }))
    .filter((run) => run.text.length > 0);
}
