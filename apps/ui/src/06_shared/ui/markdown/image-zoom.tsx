import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

const EDGE = 32;

const SCROLL_TO_CLOSE = 40;

const DURATION_MS = 260;

const MOTION = 'duration-260 ease-[cubic-bezier(0.2,0.7,0.3,1)] motion-reduce:transition-none';

const DIALOG =
  'fixed inset-0 m-0 h-full max-h-none w-full max-w-none cursor-zoom-out overflow-hidden border-0 bg-transparent p-0 backdrop:bg-transparent';

const VEIL = `absolute inset-0 bg-page-background/96 transition-opacity ${MOTION}`;

const IMAGE = `fixed max-w-none origin-top-left transition-transform ${MOTION}`;

type Size = { width: number; height: number };

type Box = Size & { left: number; top: number };

type Phase = 'opening' | 'open' | 'closing';

function isVector(src: string) {
  return new URL(src, window.location.href).pathname.toLowerCase().endsWith('.svg');
}

function fitInViewport({ width, height }: Size, vector: boolean, shownWidth: number): Box {
  const fit = Math.min((window.innerWidth - EDGE * 2) / width, (window.innerHeight - EDGE * 2) / height, vector ? Infinity : 1);
  const scale = Math.max(fit, shownWidth / width);
  const fitted = { width: width * scale, height: height * scale };

  return {
    ...fitted,
    left: (window.innerWidth - fitted.width) / 2,
    top: (window.innerHeight - fitted.height) / 2,
  };
}

function placeOver(source: HTMLImageElement, box: Box) {
  const rect = source.getBoundingClientRect();
  return `translate(${rect.left - box.left}px, ${rect.top - box.top}px) scale(${rect.width / box.width})`;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ImageZoom({ source, src, alt, onClose }: { source: HTMLImageElement; src: string; alt: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startScrollY = useRef(window.scrollY);
  const [natural, setNatural] = useState<Size>({
    width: source.naturalWidth || source.width,
    height: source.naturalHeight || source.height,
  });
  const [shownSrc, setShownSrc] = useState(source.currentSrc);
  const [phase, setPhase] = useState<Phase>('opening');
  const [, relayout] = useReducer((count: number) => count + 1, 0);

  const close = () => {
    if (phase === 'closing') return;
    setPhase('closing');
    window.setTimeout(
      () => {
        dialogRef.current?.close();
        onClose();
      },
      prefersReducedMotion() ? 0 : DURATION_MS,
    );
  };

  useLayoutEffect(() => {
    dialogRef.current?.showModal();
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase((current) => (current === 'opening' ? 'open' : current)));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const full = new Image();
    full.onload = () => {
      setNatural({ width: full.naturalWidth, height: full.naturalHeight });
      setShownSrc(full.src);
    };
    full.src = src;
    return () => {
      full.onload = null;
    };
  }, [src]);

  useEffect(() => {
    const closeAfterScroll = () => {
      if (Math.abs(window.scrollY - startScrollY.current) > SCROLL_TO_CLOSE) close();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('scroll', closeAfterScroll, { passive: true });
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', relayout);
    return () => {
      window.removeEventListener('scroll', closeAfterScroll);
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', relayout);
    };
  });

  const box = fitInViewport(natural, isVector(src), source.getBoundingClientRect().width);
  const style: CSSProperties = {
    left: box.left,
    top: box.top,
    width: box.width,
    height: box.height,
    transform: phase === 'open' ? 'none' : placeOver(source, box),
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={alt || 'Zoomed image'}
      onCancel={(event) => event.preventDefault()}
      onClick={close}
      className={DIALOG}
    >
      <div className={`${VEIL} ${phase === 'open' ? 'opacity-100' : 'opacity-0'}`} />
      <img src={shownSrc} alt={alt} style={style} className={IMAGE} />
    </dialog>,
    document.body,
  );
}
