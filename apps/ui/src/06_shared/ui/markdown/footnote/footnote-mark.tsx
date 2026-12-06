import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { FOOTNOTE_REF_STYLE } from './footnote-link';
import { FOOTNOTE_LABEL_ID } from './footnote-list';
import { FootnotePreview } from './footnote-preview';

const OPEN_DELAY_MS = 150;

const CLOSE_DELAY_MS = 120;

const OPEN_STYLE = 'data-open:bg-accent-strong data-open:text-page-background';

type FootnoteMarkProperties = {
  href?: string;
  id?: string;
  label?: string;
  className?: string;
  children?: ReactNode;
};

function useCloseOutside(open: boolean, inside: Array<RefObject<HTMLElement>>, close: () => void) {
  useEffect(() => {
    if (!open) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const closeOnOutsidePress = (event: globalThis.PointerEvent) => {
      if (!inside.some((element) => element.current?.contains(event.target as Node))) close();
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsidePress);
    window.addEventListener('resize', close);

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      window.removeEventListener('resize', close);
    };
  }, [open, inside, close]);
}

export function FootnoteMark({ href, id, label, className, children }: FootnoteMarkProperties) {
  const anchor = useRef<HTMLAnchorElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  const pointerType = useRef('mouse');
  const pressing = useRef(false);
  const [open, setOpen] = useState(false);
  const [inside] = useState(() => [anchor, card]);
  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    setOpen(false);
  }, []);

  const later = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), delay);
  };
  const stay = () => window.clearTimeout(timer.current);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useCloseOutside(open, inside, close);

  const onPointerEnter = (event: PointerEvent) => {
    pointerType.current = event.pointerType;
    if (event.pointerType === 'mouse') later(true, OPEN_DELAY_MS);
  };
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') later(false, CLOSE_DELAY_MS);
  };
  const onCardPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') stay();
  };
  const onPointerDown = (event: PointerEvent) => {
    pointerType.current = event.pointerType;
    pressing.current = true;
  };
  const onFocus = (event: FocusEvent) => {
    if (!pressing.current && event.currentTarget.matches(':focus-visible')) setOpen(true);
  };
  const onBlur = () => {
    pressing.current = false;
    later(false, CLOSE_DELAY_MS);
  };
  const onClick = (event: MouseEvent) => {
    pressing.current = false;
    const tapToPreview = event.detail > 0 && pointerType.current !== 'mouse' && !open;
    if (tapToPreview) {
      event.preventDefault();
      setOpen(true);
      return;
    }

    close();
  };

  return (
    <>
      <sup className="align-baseline leading-none">
        <a
          ref={anchor}
          id={id}
          href={href}
          aria-describedby={FOOTNOTE_LABEL_ID}
          data-open={open || undefined}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          onPointerDown={onPointerDown}
          onClick={onClick}
          onFocus={onFocus}
          onBlur={onBlur}
          className={`${FOOTNOTE_REF_STYLE} ${OPEN_STYLE} ${className ?? ''}`.trim()}
        >
          {label}
        </a>
      </sup>
      {open && (
        <FootnotePreview
          anchor={anchor}
          cardRef={card}
          href={href}
          label={label}
          onPointerEnter={onCardPointerEnter}
          onPointerLeave={onPointerLeave}
          onClose={close}
        >
          {children}
        </FootnotePreview>
      )}
    </>
  );
}
