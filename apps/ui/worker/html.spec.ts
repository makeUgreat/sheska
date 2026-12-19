import type { PostResponse } from '@sheska/contract';
import { describe, expect, it } from 'vitest';
import { injectSeoIntoHtml, renderAboutNoscript, renderLandingNoscript, renderNotFoundNoscript, renderPostNoscript } from './html';
import { buildBlogPostingJsonLd } from './metadata';

const TEMPLATE_HTML = [
  '<!doctype html>',
  '<html lang="ko">',
  '  <head>',
  '    <meta charset="UTF-8" />',
  '    <meta name="google-site-verification" content="verify-token" />',
  '    <meta name="description" content="기본 설명" />',
  '    <title>HASH</title>',
  '  </head>',
  '  <body>',
  '    <div id="root"></div>',
  '    <script type="module" src="/assets/index.js"></script>',
  '  </body>',
  '</html>',
].join('\n');

const SAMPLE_POST: PostResponse = {
  postId: 'post-1',
  sourceId: 'post-1',
  title: '첫 글 <script>',
  subtitle: '부제 설명',
  body: '## 개요\n\n본문 **내용**입니다.',
  viewCount: 3,
  summary: { status: 'ready', lines: ['핵심 요약입니다.'] },
  series: {
    name: '시리즈 A',
    position: 1,
    total: 2,
    posts: [
      { postId: 'post-1', title: '첫 글 <script>' },
      { postId: 'post-2', title: '둘째 글' },
    ],
  },
  project: 'sheska',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

describe('worker HTML SEO injector', () => {
  it('제목, 설명, canonical, OG, Twitter, JSON-LD, noscript를 주입하고 기존 인증 메타를 보존한다', () => {
    const html = injectSeoIntoHtml(TEMPLATE_HTML, {
      siteOrigin: 'https://hash.meogle.co.kr',
      metadata: {
        title: '첫 글 <script>',
        description: '부제 설명',
        canonicalPath: '/posts/post-1',
        ogType: 'article',
        jsonLd: buildBlogPostingJsonLd({
          origin: 'https://hash.meogle.co.kr',
          postId: 'post-1',
          title: '첫 글 </script>',
          description: '부제 설명',
          createdAt: SAMPLE_POST.createdAt,
          updatedAt: SAMPLE_POST.updatedAt,
        }),
      },
      noscriptHtml: renderPostNoscript(SAMPLE_POST),
    });

    expect(html).toContain('<meta name="google-site-verification" content="verify-token" />');
    expect(html).toContain('<title>첫 글 &lt;script&gt; | HASH</title>');
    expect(html).not.toContain('content="기본 설명"');
    expect(html).toContain('<meta name="description" content="부제 설명" />');
    expect(html).toContain('<link rel="canonical" href="https://hash.meogle.co.kr/posts/post-1" />');
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).toContain('<meta property="og:url" content="https://hash.meogle.co.kr/posts/post-1" />');
    expect(html).toContain('<meta name="twitter:card" content="summary" />');
    expect(html).not.toContain('</script>"');
    expect(html).toContain('\\u003c/script\\u003e');
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('<noscript><main><article><h1>첫 글 &lt;script&gt;</h1>');
    expect(html).toContain('<p>본문 내용입니다.</p>');
    expect(html).toContain('<li><a href="/posts/post-2">둘째 글</a></li>');
  });

  it('noindex 페이지는 robots 메타를 넣고 canonical과 og:url을 생략한다', () => {
    const html = injectSeoIntoHtml(TEMPLATE_HTML, {
      siteOrigin: 'https://hash.meogle.co.kr',
      metadata: {
        title: 'Not Found',
        canonicalPath: '/missing',
        noindex: true,
      },
      noscriptHtml: renderNotFoundNoscript(),
    });

    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('property="og:url"');
    expect(html).toContain('<noscript><main><h1>페이지를 찾을 수 없습니다</h1></main></noscript>');
  });

  it('랜딩과 About용 noscript HTML을 생성한다', () => {
    expect(renderLandingNoscript()).toContain('<a href="/posts">Posts</a>');
    expect(
      renderAboutNoscript([{ slug: 'sheska', name: 'Sheska', category: 'Blog', tagline: '개인 블로그', description: '설명', links: [] }]),
    ).toContain('<h2>Sheska</h2><p>개인 블로그</p>');
  });
});
