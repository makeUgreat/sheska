import type { PostResponse } from '@sheska/contract';
import type { ProjectCatalogEntry } from '../src/05_entities/project/model/project-catalog';
import { extractMarkdownBlocks } from '../src/06_shared/lib/markdown';
import {
  ABOUT_PAGE_DESCRIPTION,
  buildCanonicalUrl,
  DEFAULT_SITE_DESCRIPTION,
  type DocumentMetadata,
  formatPageTitle,
  POSTS_PAGE_DESCRIPTION,
  SITE_LOCALE,
  SITE_NAME,
} from './metadata';

const TITLE_PATTERN = /<title>[\s\S]*?<\/title>/i;
const DESCRIPTION_META_PATTERN = /\s*<meta\s+name=["']description["'][^>]*>\s*/gi;

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function escapeJsonLd(jsonLd: Record<string, unknown>): string {
  return JSON.stringify(jsonLd)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function metaTag(attribute: 'name' | 'property', key: string, content: string): string {
  return `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`;
}

function renderHeadTags(metadata: DocumentMetadata, siteOrigin: string): string {
  const title = formatPageTitle(metadata.title);
  const description = metadata.description ?? DEFAULT_SITE_DESCRIPTION;
  const canonicalUrl = !metadata.noindex && metadata.canonicalPath ? buildCanonicalUrl(siteOrigin, metadata.canonicalPath) : undefined;
  const tags = [metaTag('name', 'description', description)];

  if (metadata.noindex) {
    tags.push(metaTag('name', 'robots', 'noindex, nofollow'));
  }

  if (canonicalUrl) {
    tags.push(`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
  }

  tags.push(
    metaTag('property', 'og:site_name', SITE_NAME),
    metaTag('property', 'og:locale', SITE_LOCALE),
    metaTag('property', 'og:type', metadata.ogType ?? 'website'),
    metaTag('property', 'og:title', title),
    metaTag('property', 'og:description', description),
  );

  if (canonicalUrl) {
    tags.push(metaTag('property', 'og:url', canonicalUrl));
  }

  tags.push(
    metaTag('name', 'twitter:card', 'summary'),
    metaTag('name', 'twitter:title', title),
    metaTag('name', 'twitter:description', description),
  );

  if (metadata.jsonLd) {
    tags.push(`<script type="application/ld+json">${escapeJsonLd(metadata.jsonLd)}</script>`);
  }

  return tags.map((tag) => `    ${tag}`).join('\n');
}

export function injectSeoIntoHtml(
  templateHtml: string,
  {
    metadata,
    siteOrigin,
    noscriptHtml,
  }: {
    metadata: DocumentMetadata;
    siteOrigin: string;
    noscriptHtml?: string;
  },
): string {
  const titleTag = `<title>${escapeHtml(formatPageTitle(metadata.title))}</title>`;
  const headTags = renderHeadTags(metadata, siteOrigin);

  let html = templateHtml.replace(DESCRIPTION_META_PATTERN, '\n');
  html = TITLE_PATTERN.test(html) ? html.replace(TITLE_PATTERN, titleTag) : html.replace('</head>', `    ${titleTag}\n  </head>`);
  html = html.replace('</head>', `${headTags}\n  </head>`);

  if (noscriptHtml) {
    html = html.replace('</body>', `    <noscript>${noscriptHtml}</noscript>\n  </body>`);
  }

  return html;
}

export function renderLandingNoscript(): string {
  return [
    '<main>',
    `<h1>${escapeHtml(SITE_NAME)}</h1>`,
    `<p>${escapeHtml(DEFAULT_SITE_DESCRIPTION)}</p>`,
    '<nav><a href="/posts">Posts</a> <a href="/about">About</a></nav>',
    '</main>',
  ].join('');
}

export function renderPostsNoscript(): string {
  return [
    '<main>',
    '<h1>Posts</h1>',
    `<p>${escapeHtml(POSTS_PAGE_DESCRIPTION)}</p>`,
    '<nav><a href="/">Home</a> <a href="/about">About</a></nav>',
    '</main>',
  ].join('');
}

export function renderAboutNoscript(projects: readonly ProjectCatalogEntry[]): string {
  const projectItems = projects
    .map(
      (project) =>
        `<li><h2>${escapeHtml(project.name)}</h2><p>${escapeHtml(project.tagline)}</p><p>${escapeHtml(project.description)}</p></li>`,
    )
    .join('');

  return [
    '<main>',
    '<h1>About</h1>',
    `<p>${escapeHtml(ABOUT_PAGE_DESCRIPTION)}</p>`,
    `<section><ul>${projectItems}</ul></section>`,
    '</main>',
  ].join('');
}

export function renderPostNoscript(post: PostResponse): string {
  const parts = ['<main><article>', `<h1>${escapeHtml(post.title)}</h1>`];

  if (post.subtitle) {
    parts.push(`<p>${escapeHtml(post.subtitle)}</p>`);
  }

  if (post.summary.status === 'ready') {
    const summaryItems = post.summary.lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('');
    parts.push(`<section><ul>${summaryItems}</ul></section>`);
  }

  for (const block of extractMarkdownBlocks(post.body)) {
    parts.push(`<p>${escapeHtml(block)}</p>`);
  }

  if (post.series) {
    const seriesItems = post.series.posts
      .map((entry) => `<li><a href="/posts/${encodeURIComponent(entry.postId)}">${escapeHtml(entry.title)}</a></li>`)
      .join('');
    parts.push(`<nav><h2>${escapeHtml(post.series.name)}</h2><ul>${seriesItems}</ul></nav>`);
  }

  parts.push('<nav><a href="/posts">Posts</a></nav></article></main>');

  return parts.join('');
}

export function renderNotFoundNoscript(): string {
  return '<main><h1>페이지를 찾을 수 없습니다</h1></main>';
}
