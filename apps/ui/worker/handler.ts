import { findProjectCatalogEntry, PROJECT_CATALOG } from '../src/05_entities/project/model/project-catalog';
import { markdownToPlainText } from '../src/06_shared/lib/markdown';
import { fetchAllPosts, type FetchFn, fetchPost } from './api';
import { resolveWorkerConfig, type WorkerConfig, type WorkerEnv } from './config';
import {
  injectSeoIntoHtml,
  renderAboutNoscript,
  renderLandingNoscript,
  renderNotFoundNoscript,
  renderPostNoscript,
  renderPostsNoscript,
} from './html';
import {
  ABOUT_PAGE_DESCRIPTION,
  buildBlogPostingJsonLd,
  buildPostDescription,
  buildWebSiteJsonLd,
  DEFAULT_SITE_DESCRIPTION,
  type DocumentMetadata,
  POSTS_PAGE_DESCRIPTION,
} from './metadata';
import { buildRobotsTxt, buildSitemapXml } from './seo-files';

interface HtmlPageResult {
  readonly status: number;
  readonly metadata: DocumentMetadata;
  readonly noscriptHtml?: string;
}

const POST_DETAIL_PATTERN = /^\/posts\/([^/]+)$/;
const POST_VIEWS_PATTERN = /^\/posts\/[^/]+\/views$/;
const PROJECT_DETAIL_PATTERN = /^\/about\/([^/]+)$/;
const SOURCE_DETAIL_PATTERN = /^\/sources\/[^/]+$/;

function decodePathSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function buildResponse({ body, status, headers, isHead }: { body: string; status: number; headers: Headers; isHead: boolean }): Response {
  return new Response(isHead ? null : body, { status, headers });
}

function notFoundPage(): HtmlPageResult {
  return {
    status: 404,
    metadata: { title: 'Not Found', noindex: true },
    noscriptHtml: renderNotFoundNoscript(),
  };
}

async function resolveHtmlPage({
  pathname,
  config,
  fetchFn,
}: {
  pathname: string;
  config: WorkerConfig;
  fetchFn: FetchFn;
}): Promise<HtmlPageResult> {
  if (pathname === '/') {
    return {
      status: 200,
      metadata: {
        description: DEFAULT_SITE_DESCRIPTION,
        canonicalPath: '/',
        jsonLd: buildWebSiteJsonLd(config.siteOrigin),
      },
      noscriptHtml: renderLandingNoscript(),
    };
  }

  if (pathname === '/posts') {
    return {
      status: 200,
      metadata: {
        title: 'Posts',
        description: POSTS_PAGE_DESCRIPTION,
        canonicalPath: '/posts',
      },
      noscriptHtml: renderPostsNoscript(),
    };
  }

  if (pathname === '/about') {
    return {
      status: 200,
      metadata: {
        title: 'About',
        description: ABOUT_PAGE_DESCRIPTION,
        canonicalPath: '/about',
        ogType: 'profile',
      },
      noscriptHtml: renderAboutNoscript(PROJECT_CATALOG),
    };
  }

  if (pathname === '/sources') {
    return { status: 200, metadata: { title: 'Sources', noindex: true } };
  }

  if (SOURCE_DETAIL_PATTERN.test(pathname)) {
    return { status: 200, metadata: { title: 'Source', noindex: true } };
  }

  if (pathname === '/memos') {
    return { status: 200, metadata: { title: 'Memos', noindex: true } };
  }

  if (POST_VIEWS_PATTERN.test(pathname)) {
    return { status: 200, metadata: { title: 'View history', noindex: true } };
  }

  const projectMatch = PROJECT_DETAIL_PATTERN.exec(pathname);
  if (projectMatch) {
    const slug = decodePathSegment(projectMatch[1]);
    const project = slug ? findProjectCatalogEntry(slug) : undefined;
    if (!project) return notFoundPage();

    return {
      status: 200,
      metadata: { title: project.name, description: project.tagline, noindex: true },
    };
  }

  const postMatch = POST_DETAIL_PATTERN.exec(pathname);
  if (postMatch) {
    const postId = decodePathSegment(postMatch[1]);
    if (!postId) return notFoundPage();
    if (!config.apiBaseUrl) {
      return { status: 200, metadata: { canonicalPath: `/posts/${encodeURIComponent(postId)}` } };
    }

    const fetched = await fetchPost({ apiBaseUrl: config.apiBaseUrl, postId, fetchFn });
    switch (fetched.status) {
      case 'not_found':
        return notFoundPage();
      case 'unavailable':
        return { status: 200, metadata: { canonicalPath: `/posts/${encodeURIComponent(postId)}` } };
      case 'ok': {
        const { post } = fetched;
        const description = buildPostDescription({
          subtitle: post.subtitle,
          summaryLines: post.summary.status === 'ready' ? post.summary.lines : null,
          bodyPlainText: markdownToPlainText(post.body),
        });

        return {
          status: 200,
          metadata: {
            title: post.title,
            description,
            canonicalPath: `/posts/${encodeURIComponent(post.postId)}`,
            ogType: 'article',
            jsonLd: buildBlogPostingJsonLd({
              origin: config.siteOrigin,
              postId: post.postId,
              title: post.title,
              description,
              createdAt: post.createdAt,
              updatedAt: post.updatedAt,
            }),
          },
          noscriptHtml: renderPostNoscript(post),
        };
      }
    }
  }

  return notFoundPage();
}

export function createWorkerHandler({
  apiBaseUrl,
  siteUrl,
  fetchFn = fetch,
}: {
  apiBaseUrl?: string;
  siteUrl?: string;
  fetchFn?: FetchFn;
} = {}) {
  return {
    async fetch(request: Request, env: WorkerEnv): Promise<Response> {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
      }

      const isHead = request.method === 'HEAD';
      const requestUrl = new URL(request.url);
      const { pathname, search } = requestUrl;

      if (pathname === '/index.html') {
        return Response.redirect(new URL(`/${search}`, requestUrl), 301);
      }

      if (pathname.length > 1 && pathname.endsWith('/')) {
        const trimmed = pathname.replace(/\/+$/, '');
        return Response.redirect(new URL(`${trimmed}${search}`, requestUrl), 301);
      }

      const config = resolveWorkerConfig({ requestUrl, apiBaseUrl, siteUrl });

      if (pathname === '/robots.txt') {
        const headers = new Headers({
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        });
        if (config.isPreviewHost) headers.set('X-Robots-Tag', 'noindex, nofollow');

        return buildResponse({
          body: buildRobotsTxt({ siteOrigin: config.siteOrigin, isPreviewHost: config.isPreviewHost }),
          status: 200,
          headers,
          isHead,
        });
      }

      if (pathname === '/sitemap.xml') {
        const posts = config.apiBaseUrl ? await fetchAllPosts({ apiBaseUrl: config.apiBaseUrl, fetchFn }) : null;
        const headers = new Headers({
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': posts === null ? 'no-store' : 'public, max-age=300',
        });
        if (config.isPreviewHost) headers.set('X-Robots-Tag', 'noindex, nofollow');

        return buildResponse({
          body: buildSitemapXml({ siteOrigin: config.siteOrigin, posts: posts ?? [] }),
          status: 200,
          headers,
          isHead,
        });
      }

      const assetResponse = await env.ASSETS.fetch(new Request(new URL('/index.html', requestUrl)));
      if (!assetResponse.ok) {
        return new Response('Failed to load index.html', { status: 500 });
      }

      const templateHtml = await assetResponse.text();
      const page = await resolveHtmlPage({ pathname, config, fetchFn });
      const metadata: DocumentMetadata = config.isPreviewHost ? { ...page.metadata, noindex: true } : page.metadata;
      const html = injectSeoIntoHtml(templateHtml, {
        metadata,
        siteOrigin: config.siteOrigin,
        noscriptHtml: page.noscriptHtml,
      });

      const headers = new Headers({
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=0, must-revalidate',
      });
      if (metadata.noindex) headers.set('X-Robots-Tag', 'noindex, nofollow');

      return buildResponse({ body: html, status: page.status, headers, isHead });
    },
  };
}
