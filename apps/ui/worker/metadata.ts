export const SITE_NAME = 'HASH';
export const SITE_LOCALE = 'ko_KR';
export const DEFAULT_SITE_DESCRIPTION = 'Hash의 개발 블로그. 생각하고 배운 것들을 기록합니다.';
export const POSTS_PAGE_DESCRIPTION = 'Hash의 개발 블로그 글 목록입니다.';
export const ABOUT_PAGE_DESCRIPTION = '개발자 Hash 소개와 프로젝트 목록입니다.';

const DEFAULT_DESCRIPTION_MAX_LENGTH = 160;

export type OpenGraphType = 'website' | 'article' | 'profile';

export interface DocumentMetadata {
  readonly title?: string;
  readonly description?: string;
  readonly canonicalPath?: string;
  readonly noindex?: boolean;
  readonly ogType?: OpenGraphType;
  readonly jsonLd?: Record<string, unknown>;
}

export function formatPageTitle(title?: string): string {
  const trimmed = title?.trim();
  if (!trimmed) return SITE_NAME;

  return `${trimmed} | ${SITE_NAME}`;
}

export function toDescription(text: string, maxLength = DEFAULT_DESCRIPTION_MAX_LENGTH): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;

  const sliced = normalized.slice(0, maxLength - 1).trimEnd();
  const lastSpace = sliced.lastIndexOf(' ');
  const cutoff = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;

  return `${cutoff}…`;
}

export function buildCanonicalUrl(origin: string, path: string): string {
  const normalizedOrigin = origin.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  return `${normalizedOrigin}${normalizedPath}`;
}

export function buildPostDescription({
  subtitle,
  summaryLines,
  bodyPlainText,
}: {
  subtitle: string | null;
  summaryLines: readonly string[] | null;
  bodyPlainText: string;
}): string {
  if (subtitle?.trim()) return toDescription(subtitle);
  if (summaryLines && summaryLines.length > 0) return toDescription(summaryLines.join(' '));
  if (bodyPlainText.trim()) return toDescription(bodyPlainText);

  return DEFAULT_SITE_DESCRIPTION;
}

export function buildWebSiteJsonLd(origin: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: buildCanonicalUrl(origin, '/'),
    description: DEFAULT_SITE_DESCRIPTION,
    inLanguage: 'ko',
  };
}

export function buildBlogPostingJsonLd({
  origin,
  postId,
  title,
  description,
  createdAt,
  updatedAt,
}: {
  origin: string;
  postId: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}): Record<string, unknown> {
  const url = buildCanonicalUrl(origin, `/posts/${encodeURIComponent(postId)}`);

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    datePublished: createdAt,
    dateModified: updatedAt,
    inLanguage: 'ko',
    url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    author: {
      '@type': 'Person',
      name: SITE_NAME,
      url: buildCanonicalUrl(origin, '/about'),
    },
  };
}

export function buildPersonJsonLd({
  origin,
  name,
  englishName,
  description,
}: {
  origin: string;
  name: string;
  englishName: string;
  description: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    alternateName: englishName,
    description,
    url: buildCanonicalUrl(origin, '/about'),
  };
}
