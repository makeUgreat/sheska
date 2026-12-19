import { describe, expect, it } from 'vitest';
import {
  buildBlogPostingJsonLd,
  buildCanonicalUrl,
  buildPostDescription,
  DEFAULT_SITE_DESCRIPTION,
  formatPageTitle,
  SITE_NAME,
  toDescription,
} from './metadata';

describe('SEO metadata helpers', () => {
  it('제목이 없으면 사이트 이름만 반환한다', () => {
    expect(formatPageTitle()).toBe(SITE_NAME);
    expect(formatPageTitle('   ')).toBe(SITE_NAME);
  });

  it('제목이 있으면 사이트 이름과 함께 조합한다', () => {
    expect(formatPageTitle('Posts')).toBe('Posts | HASH');
  });

  it('긴 설명을 최대 길이에 맞춰 말줄임표로 자른다', () => {
    const text = '짧은 단어들이 공백으로 이어진 문장입니다. '.repeat(10);

    const result = toDescription(text, 50);

    expect(result.length).toBeLessThanOrEqual(50);
    expect(result.endsWith('…')).toBe(true);
  });

  it('canonical URL에서 origin 끝 슬래시를 정리해 경로와 합친다', () => {
    expect(buildCanonicalUrl('https://hash.meogle.co.kr/', '/posts/1')).toBe('https://hash.meogle.co.kr/posts/1');
    expect(buildCanonicalUrl('https://hash.meogle.co.kr', 'about')).toBe('https://hash.meogle.co.kr/about');
  });

  it('게시글 설명은 부제, AI 요약, 본문 텍스트, 기본 설명 순으로 고른다', () => {
    expect(buildPostDescription({ subtitle: '부제', summaryLines: ['요약'], bodyPlainText: '본문' })).toBe('부제');
    expect(buildPostDescription({ subtitle: null, summaryLines: ['첫 줄.', '둘째 줄.'], bodyPlainText: '본문' })).toBe('첫 줄. 둘째 줄.');
    expect(buildPostDescription({ subtitle: null, summaryLines: null, bodyPlainText: '본문 텍스트' })).toBe('본문 텍스트');
    expect(buildPostDescription({ subtitle: null, summaryLines: null, bodyPlainText: '   ' })).toBe(DEFAULT_SITE_DESCRIPTION);
  });

  it('BlogPosting JSON-LD에 게시글 메타데이터를 채운다', () => {
    const jsonLd = buildBlogPostingJsonLd({
      origin: 'https://hash.meogle.co.kr',
      postId: 'post-1',
      title: '제목',
      description: '설명',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });

    expect(jsonLd).toMatchObject({
      '@type': 'BlogPosting',
      headline: '제목',
      description: '설명',
      datePublished: '2026-01-01T00:00:00.000Z',
      dateModified: '2026-01-02T00:00:00.000Z',
      url: 'https://hash.meogle.co.kr/posts/post-1',
    });
  });
});
