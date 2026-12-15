import { createContext, useContext, type ReactNode } from 'react';
import { type Options } from 'react-markdown';

const InsideFootnotes = createContext(false);

export function useInsideFootnotes() {
  return useContext(InsideFootnotes);
}

export const FOOTNOTE_LABEL_ID = 'footnote-label';

export const FOOTNOTE_OPTIONS: Options['remarkRehypeOptions'] = {
  footnoteLabel: '각주',
  footnoteLabelTagName: 'div',
  footnoteLabelProperties: { className: ['mb-3.5', 'font-mono', 'text-label-sm', 'text-text-muted'] },
  footnoteBackContent: (_, rereferenceIndex) => (rereferenceIndex > 1 ? String(rereferenceIndex) : ''),
  footnoteBackLabel: (referenceIndex, rereferenceIndex) =>
    rereferenceIndex > 1
      ? `본문의 ${referenceIndex + 1}번 각주 ${rereferenceIndex}번째 자리로`
      : `본문의 ${referenceIndex + 1}번 각주 자리로`,
};

export function FootnoteSection({ children }: { children?: ReactNode }) {
  return (
    <section aria-labelledby={FOOTNOTE_LABEL_ID} data-footnotes className="mt-10">
      <InsideFootnotes.Provider value={true}>{children}</InsideFootnotes.Provider>
    </section>
  );
}

export function FootnoteList({ children }: { children?: ReactNode }) {
  return <ol className="m-0 grid list-none grid-cols-[minmax(28px,max-content)_1fr] gap-x-1 p-0 [counter-reset:footnote]">{children}</ol>;
}

const ITEM =
  'relative col-span-full mb-2.5 grid grid-cols-subgrid [counter-increment:footnote] [&>*]:col-start-2 ' +
  "before:col-start-1 before:row-start-1 before:whitespace-nowrap before:font-mono before:text-[12px]/[22px] before:font-medium before:text-text-muted before:content-['['_counter(footnote)_']'_/_''] " +
  '[&>p]:mb-0 [&>p+p]:mt-1.5 [&>p]:text-[14px]/[22px] [&>p]:text-text-muted ' +
  "target:before:text-accent-strong target:[&>p]:text-text-primary target:after:absolute target:after:inset-y-1 target:after:-left-3.5 target:after:w-0.5 target:after:rounded-full target:after:bg-accent target:after:content-['']";

export function FootnoteItem({ id, className, children }: { id?: string; className?: string; children?: ReactNode }) {
  return (
    <li id={id} className={`${ITEM} ${className ?? ''}`.trim()}>
      {children}
    </li>
  );
}
