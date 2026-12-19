import { describe, expect, it } from 'vitest';
import { buildRobotsTxt, buildSitemapXml } from './seo-files';

describe('worker SEO file builders', () => {
  it('운영 호스트 robots.txt는 비공개 경로를 막고 sitemap 주소를 안내한다', () => {
    const robots = buildRobotsTxt({ siteOrigin: 'https://hash.meogle.co.kr', isPreviewHost: false });

    expect(robots).toBe(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /sources',
        'Disallow: /memos',
        'Disallow: /posts/*/views',
        '',
        'Sitemap: https://hash.meogle.co.kr/sitemap.xml',
        '',
      ].join('\n'),
    );
  });

  it('프리뷰 호스트 robots.txt는 전체 크롤링을 차단한다', () => {
    const robots = buildRobotsTxt({ siteOrigin: 'https://sheska.hash.workers.dev', isPreviewHost: true });

    expect(robots).toBe('User-agent: *\nDisallow: /\n');
  });

  it('sitemap.xml에 정적 공개 경로와 발행된 게시글을 lastmod와 함께 담는다', () => {
    const xml = buildSitemapXml({
      siteOrigin: 'https://hash.meogle.co.kr',
      posts: [
        { postId: 'post-1', updatedAt: '2026-01-02T00:00:00.000Z' },
        { postId: 'post-2', updatedAt: '2026-01-05T00:00:00.000Z' },
      ],
    });

    expect(xml).toContain('<loc>https://hash.meogle.co.kr/</loc>');
    expect(xml).toContain('<loc>https://hash.meogle.co.kr/posts</loc>\n    <lastmod>2026-01-05T00:00:00.000Z</lastmod>');
    expect(xml).toContain('<loc>https://hash.meogle.co.kr/about</loc>');
    expect(xml).toContain('<loc>https://hash.meogle.co.kr/posts/post-1</loc>\n    <lastmod>2026-01-02T00:00:00.000Z</lastmod>');
    expect(xml).toContain('<loc>https://hash.meogle.co.kr/posts/post-2</loc>\n    <lastmod>2026-01-05T00:00:00.000Z</lastmod>');
  });

  it('특수 문자가 있는 postId도 안전하게 인코딩해 XML에 담는다', () => {
    const xml = buildSitemapXml({
      siteOrigin: 'https://hash.meogle.co.kr',
      posts: [{ postId: 'a&b<c>', updatedAt: '2026-01-01T00:00:00.000Z' }],
    });

    expect(xml).toContain('<loc>https://hash.meogle.co.kr/posts/a%26b%3Cc%3E</loc>');
  });
});
