import { buildCanonicalUrl } from './metadata';

export interface SitemapPost {
  readonly postId: string;
  readonly updatedAt: string;
}

const DISALLOWED_PATHS = ['/sources', '/memos', '/posts/*/views'] as const;

function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

function findLatestUpdatedAt(posts: readonly SitemapPost[]): string | undefined {
  let latest: string | undefined;

  for (const post of posts) {
    if (!latest || post.updatedAt > latest) {
      latest = post.updatedAt;
    }
  }

  return latest;
}

function renderUrlEntry({ loc, lastmod }: { loc: string; lastmod?: string }): string {
  const lines = ['  <url>', `    <loc>${escapeXml(loc)}</loc>`];
  if (lastmod) {
    lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
  }
  lines.push('  </url>');

  return lines.join('\n');
}

export function buildRobotsTxt({ siteOrigin, isPreviewHost }: { siteOrigin: string; isPreviewHost: boolean }): string {
  if (isPreviewHost) {
    return ['User-agent: *', 'Disallow: /', ''].join('\n');
  }

  const lines = [
    'User-agent: *',
    'Allow: /',
    ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${buildCanonicalUrl(siteOrigin, '/sitemap.xml')}`,
    '',
  ];

  return lines.join('\n');
}

export function buildSitemapXml({ siteOrigin, posts }: { siteOrigin: string; posts: readonly SitemapPost[] }): string {
  const latestPostUpdatedAt = findLatestUpdatedAt(posts);
  const entries = [
    { loc: buildCanonicalUrl(siteOrigin, '/') },
    { loc: buildCanonicalUrl(siteOrigin, '/posts'), lastmod: latestPostUpdatedAt },
    { loc: buildCanonicalUrl(siteOrigin, '/about') },
    ...posts.map((post) => ({
      loc: buildCanonicalUrl(siteOrigin, `/posts/${encodeURIComponent(post.postId)}`),
      lastmod: post.updatedAt,
    })),
  ];

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(renderUrlEntry),
    '</urlset>',
    '',
  ].join('\n');
}
