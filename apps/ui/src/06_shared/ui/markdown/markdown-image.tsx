import { useRef, useState, type MouseEvent } from 'react';
import { type Components } from 'react-markdown';
import { useAttachmentBaseUrl } from './attachment-base-url';
import { ImageZoom } from './image-zoom';
import imageUnavailable from './image-unavailable.svg';
import { useInsideLink } from './inside-link';

const URL_SCHEME = /^[a-z][a-z\d+.-]*:/i;
const OBSIDIAN_SIZE = /^(.*)\|(\d+)(?:x(\d+))?$/;

/** Obsidian은 `![설명|300](a.png)`처럼 alt 끝의 `|폭` 또는 `|폭x높이`로 크기를 정한다. */
function readObsidianSize(alt: string) {
  const match = OBSIDIAN_SIZE.exec(alt);
  if (!match) return { text: alt };

  const [, text, width, height] = match;
  return {
    text: text.trim(),
    width: Number(width),
    height: height ? Number(height) : undefined,
  };
}

/**
 * Scheme이 없는 `src`는 vault 절대 경로다. 첨부 파일 저장소는 object를 `vault/<경로>`에 둔다.
 * Markdown의 `src`는 이미 `%20`처럼 인코딩되어 있어 다시 인코딩하지 않는다.
 */
export const MarkdownImage: Components['img'] = function MarkdownImage({ src, alt, title }) {
  const attachmentBaseUrl = useAttachmentBaseUrl();
  const insideLink = useInsideLink();
  const imageRef = useRef<HTMLImageElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [failedSrc, setFailedSrc] = useState<string>();
  const [zoomSource, setZoomSource] = useState<HTMLImageElement | null>(null);
  const { text, width, height } = readObsidianSize(alt ?? '');
  const isVaultPath = !!src && !URL_SCHEME.test(src);
  const resolvedSrc = isVaultPath ? `${attachmentBaseUrl}/vault/${src}` : src;
  const zoomSrc = isVaultPath ? `${attachmentBaseUrl}/full/${src}` : src;
  const unavailable = !resolvedSrc || failedSrc === resolvedSrc;

  const image = (
    <img
      ref={imageRef}
      src={unavailable ? imageUnavailable : resolvedSrc}
      alt={unavailable ? text || 'Image unavailable' : text}
      title={title}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(resolvedSrc)}
      style={zoomSource ? { visibility: 'hidden' } : undefined}
      className="inline-block"
    />
  );
  if (!zoomSrc || unavailable || insideLink) return image;

  const zoomIn = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setZoomSource(imageRef.current);
  };
  const zoomOut = () => {
    setZoomSource(null);
    linkRef.current?.focus();
  };

  return (
    <>
      <a ref={linkRef} href={zoomSrc} target="_blank" rel="noopener noreferrer" onClick={zoomIn} className="cursor-zoom-in">
        {image}
      </a>
      {zoomSource && <ImageZoom source={zoomSource} src={zoomSrc} alt={text} onClose={zoomOut} />}
    </>
  );
};
