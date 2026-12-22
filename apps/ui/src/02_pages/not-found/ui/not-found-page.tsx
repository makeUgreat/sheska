import { useDocumentTitle } from '@/shared/lib';

const GHOST = 'h-2 rounded-[3px] bg-outline-variant/6';
const GHOST_STRONG = 'h-[22px] rounded bg-outline-variant/9';
const GHOST_SUB = 'h-[13px] rounded-[3px] bg-outline-variant/7';
const RISE = 'animate-[terminal-line-in_420ms_cubic-bezier(0.2,0.7,0.3,1)_both] motion-reduce:animate-none';
const FADE_OUT = '[mask-image:linear-gradient(rgb(0_0_0/0.76)_25%,transparent_94%)]';
const LABEL_DELAY_MS = 320;

const PARAGRAPH_LINES = [
  { width: 'w-[95%]', delayMs: 140 },
  { width: 'w-[88%]', delayMs: 180 },
  { width: 'w-[91%]', delayMs: 220 },
  { width: 'w-[54%]', delayMs: 260 },
] as const;

export function NotFoundPage() {
  useDocumentTitle('Not Found');

  return (
    <main className="mx-auto max-w-measure px-4 pb-32 pt-20">
      <div aria-hidden="true" className={FADE_OUT}>
        <div className={`w-[22%] ${GHOST} ${RISE}`} />
        <div className={`mt-3.5 w-[70%] ${GHOST_STRONG} ${RISE}`} />
        <div className={`mt-3 w-[44%] opacity-70 ${GHOST} ${RISE}`} />

        <div className={`relative mt-9.5 flex items-center ${RISE}`} style={{ animationDelay: '100ms' }}>
          <span className="mr-2.5 font-mono text-[13px] text-outline-variant/18 margin-label:absolute margin-label:right-[calc(100%+var(--spacing-gutter))] margin-label:mr-0">
            ##
          </span>
          <div className={`w-[34%] ${GHOST_SUB}`} />
        </div>

        {PARAGRAPH_LINES.map(({ width, delayMs }, index) => (
          <div
            key={width}
            className={`${index === 0 ? 'mt-4' : 'mt-3.5'} ${width} ${GHOST} ${RISE}`}
            style={{ animationDelay: `${delayMs}ms` }}
          />
        ))}
      </div>

      <h1
        className="mt-6 animate-fade-in text-center text-[13px] font-normal text-text-muted motion-reduce:animate-none"
        style={{ animationDelay: `${LABEL_DELAY_MS}ms` }}
      >
        페이지를 찾을 수 없습니다
      </h1>
    </main>
  );
}
