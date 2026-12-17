import { type Element } from 'hast';
import { type ComponentProps, type ReactNode } from 'react';
import { type Components } from 'react-markdown';
import { CodeBlock, isMathBlock, useInsideCodeBlock } from './code-block';
import { FootnoteBackLink, FootnoteRef } from './footnote/footnote-link';
import { FootnoteItem, FootnoteList, FootnoteSection, useInsideFootnotes } from './footnote/footnote-list';
import { FootnoteMark } from './footnote/footnote-mark';
import { FOOTNOTE_MARK_ELEMENT } from './footnote/rehype-footnote-mark';
import { InsideLink } from './inside-link';
import { MarkdownImage } from './markdown-image';
import { CALLOUT_ELEMENT, CALLOUT_TITLE_ELEMENT, WIKI_LINK_ELEMENT } from '../../lib/markdown';
import { Callout, CalloutTitle } from './obsidian/callout';
import { LINK_STYLE, WikiLink } from './obsidian/wiki-link';

/** Anchor로 이동하면 목적지가 sticky header 뒤에 가려진다. */
const BELOW_HEADER = 'scroll-mt-[calc(var(--spacing-header)+var(--spacing-gutter))]';

/**
 * Loose list도 tight list 간격으로 그린다.
 * 항목 안의 코드 블록과 표는 본문용 간격을 쓰면 어느 항목에 속하는지 흐려진다.
 */
const LIST_BASE =
  'mb-5 space-y-1.5 text-body-prose text-text-secondary ' +
  '[&_li>p]:mb-0 [&_ul]:mt-1.5 [&_ul]:mb-0 [&_ol]:mt-1.5 [&_ol]:mb-0 ' +
  '[&_li>div]:mt-2 [&_li>div]:mb-4';

function anchored(id: string | undefined, className: string) {
  return id ? `${className} ${BELOW_HEADER}`.trim() : className;
}

/** KaTeX의 `.katex-display`와 같은 여백이라야 수식이 도착할 때 아래 글이 덜 움직인다. */
const DISPLAY_MATH_SOURCE = 'my-[1em] block text-center';

/**
 * KaTeX가 도착하기 전의 수식은 code 모양 없이 원문 글자로 둔다.
 * Fence 안의 code는 highlighter가 붙인 class를 그대로 들고 가야 token ink가 걸린다.
 */
function CodeText({ className, children }: { className?: string; children?: ReactNode }) {
  const insideCodeBlock = useInsideCodeBlock();
  if (className?.includes('math-display')) return <span className={DISPLAY_MATH_SOURCE}>{children}</span>;
  if (className?.includes('math-inline')) return <span>{children}</span>;

  return insideCodeBlock ? (
    <code className={className}>{children}</code>
  ) : (
    <code className="mx-0.5 font-mono text-[0.9375em] text-accent-strong">{children}</code>
  );
}

/** 수식 block에 code fence의 언어 라벨과 복사 버튼을 붙이면 KaTeX가 도착할 때 사라진다. */
function Pre({ node, children }: { node?: Element; children?: ReactNode }) {
  return isMathBlock(node) ? <>{children}</> : <CodeBlock node={node}>{children}</CodeBlock>;
}

/** 넓은 화면에서는 얕은 단계일수록 본문 왼쪽 끝보다 더 왼쪽에서 시작해 깊이가 위치로도 보인다. */
const HEADING_STYLE = {
  h2: 'mt-12 mb-4 font-sans text-headline-sm text-text-primary [--outdent:--spacing(4)]',
  h3: 'mt-10 mb-3 font-sans text-title-lg text-text-primary [--outdent:--spacing(3)]',
  h4: 'mt-8 mb-2 font-sans text-title-md text-text-primary [--outdent:--spacing(2)]',
  h5: 'mt-6 mb-2 font-sans text-title-sm text-text-primary [--outdent:--spacing(1)]',
  h6: 'mt-4 mb-2 font-mono text-label-sm uppercase text-text-primary [--outdent:0px]',
} as const;

const OUTDENTED = 'margin-label:-ml-(--outdent)';

type HeadingTag = keyof typeof HEADING_STYLE;

/**
 * 넓은 화면에서는 기호를 왼쪽 여백의 한 세로선에 걸어 heading 내어쓰기와 상관없이 같은 자리에 둔다.
 * Pseudo-element라 복사 결과에 섞이지 않고, `/ ''` 대체 텍스트로 스크린 리더도 읽지 않는다.
 * `justify-end`라야 기호 길이와 상관없이 오른쪽 끝이 세로선에 맞는다.
 */
const SOURCE_MARK =
  'before:mr-2 before:font-mono before:font-normal before:tracking-normal before:text-[0.8em] ' +
  'margin-label:before:ml-[calc(var(--outdent)-var(--spacing-margin-label)-var(--mark-gap))] margin-label:before:mr-[calc(var(--mark-gap)-var(--outdent))] ' +
  'margin-label:before:inline-flex margin-label:before:w-(--spacing-margin-label) margin-label:before:justify-end margin-label:before:opacity-0 ' +
  '[--mark-gap:--spacing(8)]';

const SECTION_MARK = `${SOURCE_MARK} before:text-accent`;

const SUBSECTION_MARK = `${SOURCE_MARK} before:text-text-muted`;

/** 기호는 낮춘 뒤의 tag가 아니라 원문 단계를 따른다. `#####`와 `######`는 같은 h6로 그려진다. */
const HEADING_MARK = {
  h1: `${SECTION_MARK} before:content-['#'_/_'']`,
  h2: `${SUBSECTION_MARK} before:content-['##'_/_'']`,
  h3: `${SUBSECTION_MARK} before:content-['###'_/_'']`,
  h4: `${SUBSECTION_MARK} before:content-['####'_/_'']`,
  h5: `${SUBSECTION_MARK} before:content-['#####'_/_'']`,
  h6: `${SUBSECTION_MARK} before:content-['######'_/_'']`,
} as const;

type SourceHeading = keyof typeof HEADING_MARK;

/** 본문은 page 제목 `<h1>` 아래에 놓이므로 모든 heading을 한 단계씩 낮춘다. */
const BELOW_TITLE = { h1: 'h2', h2: 'h3', h3: 'h4', h4: 'h5', h5: 'h6', h6: 'h6' } as const satisfies Record<SourceHeading, HeadingTag>;

const HeadingBelowTitle = (source: SourceHeading): Components['h1'] => {
  const Tag = BELOW_TITLE[source];

  return function Heading({ children, id }) {
    return (
      <Tag id={id} className={`${HEADING_STYLE[Tag]} ${OUTDENTED} ${HEADING_MARK[source]} ${BELOW_HEADER}`}>
        {children}
      </Tag>
    );
  };
};

/** `::marker`의 글꼴은 Safari가 무시한다. 그래도 기호 문자 자체는 같으므로 그대로 둔다. */
const LIST_MARK = 'marker:font-mono marker:text-code-snippet marker:text-text-muted';

const ROOT_NODE =
  '[:not(li)>&>li]:relative [:not(li)>&>li]:before:absolute [:not(li)>&>li]:before:top-[11px] [:not(li)>&>li]:before:-left-3.5 ' +
  "[:not(li)>&>li]:before:size-1.5 [:not(li)>&>li]:before:rounded-full [:not(li)>&>li]:before:bg-outline-variant/55 [:not(li)>&>li]:before:content-['']";

/**
 * 중첩 목록은 `-` 대신 tree 연결선으로 부모와 이어 그린다. 마지막 항목에서 세로선이 끝나 목록의 끝이 보인다.
 * 선의 높이는 본문 첫 줄 가운데(28px 줄의 14px)와 항목 사이 간격(6px)에 맞춘 값이다.
 */
const TREE_BRANCH =
  '[li>&]:list-none [li>&]:pl-5.5 [li>&>li]:relative ' +
  "[li>&>li]:before:absolute [li>&>li]:before:-top-1.5 [li>&>li]:before:-left-4 [li>&>li]:before:h-5 [li>&>li]:before:w-2.5 [li>&>li]:before:border-b [li>&>li]:before:border-l [li>&>li]:before:border-outline-variant/30 [li>&>li]:before:content-[''] " +
  '[li>&>li:first-child]:before:top-0 [li>&>li:first-child]:before:h-3.5 ' +
  "[li>&>li:not(:last-child)]:after:absolute [li>&>li:not(:last-child)]:after:top-3.5 [li>&>li:not(:last-child)]:after:bottom-0 [li>&>li:not(:last-child)]:after:-left-4 [li>&>li:not(:last-child)]:after:border-l [li>&>li:not(:last-child)]:after:border-outline-variant/30 [li>&>li:not(:last-child)]:after:content-['']";

/** Checkbox는 상태를 읽기 도구에 전하려고 남기고, 눈에는 원문 표기만 보인다. */
const TASK_MARK = 'shrink-0 font-mono text-code-snippet';

const DONE_MARK = `${TASK_MARK} text-accent-strong before:content-['[x]'_/_'']`;

const TODO_MARK = `${TASK_MARK} text-text-muted before:content-['[_]'_/_'']`;

const QUOTE =
  "relative my-8 pl-5 font-serif text-text-primary before:absolute before:-top-1.5 before:-left-1 before:text-[40px] before:leading-none before:text-accent before:content-['“'_/_''] " +
  '[&>p]:mb-2 [&>p:last-child]:mb-0 [&>p]:text-[17px]/[1.7] [&>p]:font-medium [&>p]:text-text-primary [&_:is(ul,ol)]:font-sans';

function ListItem({ className, children, id }: ComponentProps<'li'>) {
  const insideFootnotes = useInsideFootnotes();
  if (insideFootnotes) {
    return (
      <FootnoteItem id={id} className={BELOW_HEADER}>
        {children}
      </FootnoteItem>
    );
  }

  return className?.includes('task-list-item') ? (
    <li id={id} className={anchored(id, 'flex items-baseline gap-2')}>
      {children}
    </li>
  ) : (
    <li id={id} className={id ? BELOW_HEADER : undefined}>
      {children}
    </li>
  );
}

/** Mono 숫자와 마침표는 `pl-4`보다 넓어서 두 자리 번호가 화면 밖으로 나간다. */
function OrderedList({ id, children }: ComponentProps<'ol'>) {
  const insideFootnotes = useInsideFootnotes();
  if (insideFootnotes) return <FootnoteList>{children}</FootnoteList>;

  return (
    <ol id={id} className={anchored(id, `${LIST_BASE} ${LIST_MARK} list-decimal pl-6`)}>
      {children}
    </ol>
  );
}

const components: Components = {
  h1: HeadingBelowTitle('h1'),
  h2: HeadingBelowTitle('h2'),
  h3: HeadingBelowTitle('h3'),
  h4: HeadingBelowTitle('h4'),
  h5: HeadingBelowTitle('h5'),
  h6: HeadingBelowTitle('h6'),
  p: ({ id, children }) => (
    <p id={id} className={anchored(id, 'mb-5 text-body-prose text-text-secondary')}>
      {children}
    </p>
  ),
  li: ListItem,
  input: ({ checked }) => (
    <>
      <input type="checkbox" checked={checked} disabled className="sr-only" />
      <span aria-hidden="true" className={checked ? DONE_MARK : TODO_MARK} />
    </>
  ),
  strong: ({ children }) => <strong className="font-medium text-text-primary">{children}</strong>,
  em: ({ children }) => <em className="italic [font-synthesis-style:auto]">{children}</em>,
  del: ({ children }) => <del className="text-text-muted line-through">{children}</del>,
  table: ({ id, children }) => (
    <div id={id} className={anchored(id, 'my-7 overflow-x-auto')}>
      <table className="w-full border-collapse text-left text-body-sm text-text-secondary">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-text-primary px-3.5 py-2 first:pl-0 last:pr-0 text-[13px]/[1.5] font-semibold text-text-primary">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="border-b border-plate-line px-3.5 py-2 first:pl-0 last:pr-0 align-top">{children}</td>,
  ul: ({ className, children, id }) =>
    className?.includes('contains-task-list') ? (
      <ul id={id} className={anchored(id, `${LIST_BASE} list-none pl-0`)}>
        {children}
      </ul>
    ) : (
      <ul id={id} className={anchored(id, `${LIST_BASE} list-none pl-4 ${ROOT_NODE} ${TREE_BRANCH}`)}>
        {children}
      </ul>
    ),
  ol: OrderedList,
  blockquote: ({ id, children }) => (
    <blockquote id={id} className={anchored(id, QUOTE)}>
      {children}
    </blockquote>
  ),
  hr: () => (
    <hr className="my-12 h-auto border-0 bg-[linear-gradient(var(--color-plate-line),var(--color-plate-line)),linear-gradient(var(--color-plate-line),var(--color-plate-line))] bg-[size:calc(50%-24px)_1px] bg-[position:left_center,right_center] bg-no-repeat text-center font-serif text-[16px] leading-none text-accent before:content-['⁂'_/_'']" />
  ),
  a: ({ node, children, href, id, 'aria-describedby': describedBy, 'aria-label': label }) => {
    if (node?.properties.dataFootnoteRef) {
      return (
        <FootnoteRef id={id} href={href} describedBy={describedBy} className={BELOW_HEADER}>
          {children}
        </FootnoteRef>
      );
    }
    if (node?.properties.dataFootnoteBackref !== undefined) {
      return (
        <FootnoteBackLink href={href} label={label}>
          {children}
        </FootnoteBackLink>
      );
    }

    return (
      <a href={href} className={LINK_STYLE}>
        <InsideLink.Provider value={true}>{children}</InsideLink.Provider>
      </a>
    );
  },
  sup: ({ children }) => <sup className="align-baseline leading-none">{children}</sup>,
  section: ({ node, children, ...props }) =>
    node?.properties.dataFootnotes ? <FootnoteSection>{children}</FootnoteSection> : <section {...props}>{children}</section>,
  img: MarkdownImage,
  pre: Pre,
  code: CodeText,
};

/**
 * Heading id를 여기서 따로 만들지 않는다. `parseOutline`이 읽는 id와 어긋나지 않으려면
 * `remarkHeadingId`가 트리에 새긴 값을 그대로 받아야 한다.
 */
export const MARKDOWN_COMPONENTS = {
  ...components,
  [WIKI_LINK_ELEMENT]: WikiLink,
  [CALLOUT_ELEMENT]: ({ id, type, fold, children }: ComponentProps<typeof Callout>) => (
    <Callout id={id} type={type} fold={fold} className={anchored(id, '')}>
      {children}
    </Callout>
  ),
  [CALLOUT_TITLE_ELEMENT]: CalloutTitle,
  [FOOTNOTE_MARK_ELEMENT]: (props: ComponentProps<typeof FootnoteMark>) => <FootnoteMark {...props} className={BELOW_HEADER} />,
} as Components;
