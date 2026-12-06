import { useLayoutEffect, useState, type PointerEventHandler, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

const GAP = 8;

const EDGE = 16;

const ALIGN_BEFORE_REF = 24;

type Position = { top: number; left: number };

function placeNear(ref: HTMLElement, card: HTMLElement): Position {
  const box = ref.getBoundingClientRect();
  const fitsBelow = box.bottom + GAP + card.offsetHeight <= window.innerHeight - EDGE;
  const fitsAbove = box.top - GAP - card.offsetHeight >= EDGE;
  const top = fitsBelow || !fitsAbove ? box.bottom + GAP : box.top - GAP - card.offsetHeight;
  const left = Math.min(Math.max(box.left - ALIGN_BEFORE_REF, EDGE), window.innerWidth - card.offsetWidth - EDGE);

  return { top: top + window.scrollY, left: left + window.scrollX };
}

const CARD =
  'absolute z-30 w-[min(360px,calc(100vw-32px))] rounded-[10px] border border-outline-variant/15 bg-page-background px-3.5 pt-2.5 pb-3 break-words break-keep ' +
  'shadow-[0_8px_28px_rgb(16_19_25/0.1),0_1px_2px_rgb(16_19_25/0.06)] ' +
  '[&_p]:mb-0 [&_p]:text-[14px]/[22px] [&_p]:text-text-secondary [&_p+p]:mt-1.5';

const HEAD = 'mb-1 flex items-baseline justify-between font-mono text-label-sm tracking-normal';

const TO_LIST = 'text-text-muted no-underline hover:text-accent-strong';

export function FootnotePreview({
  anchor,
  cardRef,
  href,
  label,
  onPointerEnter,
  onPointerLeave,
  onClose,
  children,
}: {
  anchor: RefObject<HTMLAnchorElement>;
  cardRef: RefObject<HTMLDivElement>;
  href?: string;
  label?: string;
  onPointerEnter: PointerEventHandler;
  onPointerLeave: PointerEventHandler;
  onClose: () => void;
  children?: ReactNode;
}) {
  const [position, setPosition] = useState<Position | null>(null);

  useLayoutEffect(() => {
    if (anchor.current && cardRef.current) setPosition(placeNear(anchor.current, cardRef.current));
  }, [anchor, cardRef]);

  return createPortal(
    <div
      ref={cardRef}
      role="note"
      aria-label={`각주 ${label}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      style={position ?? { top: 0, left: 0, visibility: 'hidden' }}
      className={CARD}
    >
      <div className={HEAD}>
        <span className="text-accent-strong">[{label}]</span>
        <a href={href} onClick={onClose} className={TO_LIST}>
          목록에서 보기 ↓
        </a>
      </div>
      {children}
    </div>,
    document.body,
  );
}
