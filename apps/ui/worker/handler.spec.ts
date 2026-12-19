import { describe, expect, it, vi } from 'vitest';
import type { WorkerEnv } from './config';
import { createWorkerHandler } from './handler';

const TEMPLATE_HTML = [
  '<!doctype html>',
  '<html lang="ko">',
  '  <head>',
  '    <meta charset="UTF-8" />',
  '    <meta name="google-site-verification" content="verify-google" />',
  '    <meta name="description" content="기본 설명" />',
  '    <title>HASH</title>',
  '  </head>',
  '  <body>',
  '    <div id="root"></div>',
  '  </body>',
  '</html>',
].join('\n');

const NOW = '2026-01-01T00:00:00.000Z';

function buildEnv(): WorkerEnv {
  return {
    ASSETS: {
      fetch: vi.fn().mockImplementation(() => Promise.resolve(new Response(TEMPLATE_HTML, { status: 200 }))),
    },
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Cloudflare Worker SEO handler', () => {
  it('robots.txt를 운영 호스트와 프리뷰 호스트에 맞게 반환한다', async () => {
    const handler = createWorkerHandler({ apiBaseUrl: 'https://api.example.com' });
    const env = buildEnv();

    const prodRes = await handler.fetch(new Request('https://hash.meogle.co.kr/robots.txt'), env);
    expect(prodRes.status).toBe(200);
    expect(prodRes.headers.get('X-Robots-Tag')).toBeNull();
    expect(await prodRes.text()).toContain('Sitemap: https://hash.meogle.co.kr/sitemap.xml');

    const previewRes = await handler.fetch(new Request('https://sheska.hash.workers.dev/robots.txt'), env);
    expect(previewRes.status).toBe(200);
    expect(previewRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(await previewRes.text()).toBe('User-agent: *\nDisallow: /\n');
  });

  it('sitemap.xml에 발행된 게시글을 담아 반환하고 API 장애 시 no-store로 폴백한다', async () => {
    const okFetch = vi.fn().mockResolvedValue(
      jsonResponse({
        posts: [
          {
            postId: 'post-1',
            sourceId: 'post-1',
            title: '첫 글',
            subtitle: null,
            viewCount: 1,
            summary: { status: 'pending' },
            series: null,
            project: null,
            createdAt: NOW,
            updatedAt: NOW,
          },
        ],
        nextCursor: null,
      }),
    );
    const handler = createWorkerHandler({ apiBaseUrl: 'https://api.example.com', fetchFn: okFetch });
    const res = await handler.fetch(new Request('https://hash.meogle.co.kr/sitemap.xml'), buildEnv());
    const xml = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=300');
    expect(xml).toContain('<loc>https://hash.meogle.co.kr/posts/post-1</loc>');

    const failHandler = createWorkerHandler({
      apiBaseUrl: 'https://api.example.com',
      fetchFn: vi.fn().mockRejectedValue(new Error('down')),
    });
    const failRes = await failHandler.fetch(new Request('https://hash.meogle.co.kr/sitemap.xml'), buildEnv());
    expect(failRes.status).toBe(200);
    expect(failRes.headers.get('Cache-Control')).toBe('no-store');
  });

  it('/index.html과 끝 슬래시 경로는 301로 정규화한다', async () => {
    const handler = createWorkerHandler();
    const env = buildEnv();

    const indexRes = await handler.fetch(new Request('https://hash.meogle.co.kr/index.html'), env);
    expect(indexRes.status).toBe(301);
    expect(indexRes.headers.get('Location')).toBe('https://hash.meogle.co.kr/');

    const slashRes = await handler.fetch(new Request('https://hash.meogle.co.kr/posts/?project=sheska'), env);
    expect(slashRes.status).toBe(301);
    expect(slashRes.headers.get('Location')).toBe('https://hash.meogle.co.kr/posts?project=sheska');
  });

  it('공개 정적 라우트(/, /posts, /about)에 canonical, JSON-LD, noscript를 주입한다', async () => {
    const handler = createWorkerHandler();
    const env = buildEnv();

    const homeRes = await handler.fetch(new Request('https://hash.meogle.co.kr/'), env);
    const homeHtml = await homeRes.text();
    expect(homeRes.status).toBe(200);
    expect(homeHtml).toContain('"@type":"WebSite"');
    expect(homeHtml).toContain('<link rel="canonical" href="https://hash.meogle.co.kr/" />');

    const postsRes = await handler.fetch(new Request('https://hash.meogle.co.kr/posts?project=sheska'), env);
    const postsHtml = await postsRes.text();
    expect(postsRes.status).toBe(200);
    expect(postsHtml).toContain('<title>Posts | HASH</title>');
    expect(postsHtml).toContain('<link rel="canonical" href="https://hash.meogle.co.kr/posts" />');

    const aboutRes = await handler.fetch(new Request('https://hash.meogle.co.kr/about'), env);
    const aboutHtml = await aboutRes.text();
    expect(aboutRes.status).toBe(200);
    expect(aboutHtml).toContain('<title>About | HASH</title>');
    expect(aboutHtml).toContain('Sheska');
  });

  it('게시글 상세는 메타·BlogPosting JSON-LD·noscript 본문을 주입하고, 없는 글은 HTTP 404를 반환한다', async () => {
    const fetchFn = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith('/posts/post-1')) {
        return Promise.resolve(
          jsonResponse({
            postId: 'post-1',
            sourceId: 'post-1',
            title: '구글 SEO 정리',
            subtitle: null,
            body: '## 배경\n\n검색 노출을 위한 작업입니다.',
            viewCount: 10,
            summary: { status: 'ready', lines: ['SEO 핵심 요약입니다.'] },
            series: null,
            project: 'sheska',
            createdAt: NOW,
            updatedAt: NOW,
          }),
        );
      }

      return Promise.resolve(jsonResponse({ code: 'post.not_found', details: {} }, 404));
    });
    const handler = createWorkerHandler({ apiBaseUrl: 'https://api.example.com', fetchFn });
    const env = buildEnv();

    const okRes = await handler.fetch(new Request('https://hash.meogle.co.kr/posts/post-1'), env);
    const okHtml = await okRes.text();
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('X-Robots-Tag')).toBeNull();
    expect(okHtml).toContain('<title>구글 SEO 정리 | HASH</title>');
    expect(okHtml).toContain('<meta name="description" content="SEO 핵심 요약입니다." />');
    expect(okHtml).toContain('"@type":"BlogPosting"');
    expect(okHtml).toContain('<p>검색 노출을 위한 작업입니다.</p>');

    const missingRes = await handler.fetch(new Request('https://hash.meogle.co.kr/posts/missing'), env);
    const missingHtml = await missingRes.text();
    expect(missingRes.status).toBe(404);
    expect(missingRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(missingHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
  });

  it('게시글 API 장애 시 200 폴백을 반환하고 noindex를 붙이지 않는다', async () => {
    const handler = createWorkerHandler({
      apiBaseUrl: 'https://api.example.com',
      fetchFn: vi.fn().mockResolvedValue(new Response('fail', { status: 503 })),
    });

    const res = await handler.fetch(new Request('https://hash.meogle.co.kr/posts/post-1'), buildEnv());
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBeNull();
    expect(html).not.toContain('noindex');
  });

  it('비공개 경로와 준비 중인 프로젝트 경로는 200 + noindex를, 없는 경로는 실제 404를 반환한다', async () => {
    const handler = createWorkerHandler();
    const env = buildEnv();

    for (const path of ['/sources', '/sources/1', '/memos', '/posts/1/views', '/about/sheska']) {
      const res = await handler.fetch(new Request(`https://hash.meogle.co.kr${path}`), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    }

    for (const path of ['/about/unknown', '/not-a-real-page']) {
      const res = await handler.fetch(new Request(`https://hash.meogle.co.kr${path}`), env);
      expect(res.status).toBe(404);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    }
  });

  it('프리뷰 호스트에서는 공개 경로에도 noindex를 강제한다', async () => {
    const handler = createWorkerHandler();
    const res = await handler.fetch(new Request('https://sheska.hash.workers.dev/'), buildEnv());
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
  });

  it('HEAD 요청은 본문 없이 상태와 헤더를 반환하고 GET/HEAD 외 메서드는 405를 반환한다', async () => {
    const handler = createWorkerHandler();
    const env = buildEnv();

    const headRes = await handler.fetch(new Request('https://hash.meogle.co.kr/posts', { method: 'HEAD' }), env);
    expect(headRes.status).toBe(200);
    expect(await headRes.text()).toBe('');

    const postRes = await handler.fetch(new Request('https://hash.meogle.co.kr/posts', { method: 'POST' }), env);
    expect(postRes.status).toBe(405);
  });
});
