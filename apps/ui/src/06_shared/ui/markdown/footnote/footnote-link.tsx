import { type ReactNode } from 'react';

export const FOOTNOTE_REF_STYLE =
  'relative -top-[0.55em] rounded-xs px-px font-mono text-[11px] font-medium text-accent-strong no-underline ' +
  "before:content-['['_/_''] after:content-[']'_/_''] hover:bg-accent-strong hover:text-page-background";

export function FootnoteRef({
  id,
  href,
  describedBy,
  className,
  children,
}: {
  id?: string;
  href?: string;
  describedBy?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <a id={id} href={href} aria-describedby={describedBy} className={`${FOOTNOTE_REF_STYLE} ${className ?? ''}`.trim()}>
      {children}
    </a>
  );
}

const BACK = "ml-1 font-mono text-label-sm text-text-muted no-underline before:content-['↑'_/_''] hover:text-accent-strong";

export function FootnoteBackLink({ href, label, children }: { href?: string; label?: string; children?: ReactNode }) {
  return (
    <a href={href} aria-label={label} className={BACK}>
      {children}
    </a>
  );
}
