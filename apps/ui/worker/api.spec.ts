import { describe, expect, it, vi } from 'vitest';
import { fetchAllPosts, fetchPost } from './api';

const NOW = '2026-01-01T00:00:00.000Z';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeListItem(postId: string) {
  return {
    postId,
    sourceId: postId,
    title: `Title ${postId}`,
    subtitle: null,
    viewCount: 0,
    summary: { status: 'pending' as const },
    series: null,
    project: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

describe('worker API client', () => {
  it('게시글 조회가 성공하면 검증된 게시글을 반환한다', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      jsonResponse({
        ...makeListItem('post-1'),
        body: '# Hello',
      }),
    );

    const result = await fetchPost({ apiBaseUrl: 'https://api.example.com', postId: 'post-1', fetchFn });

    expect(result.status).toBe('ok');
    if (result.status === 'ok') {
      expect(result.post.title).toBe('Title post-1');
    }
  });

  it('게시글이 404면 not_found를 반환한다', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse({ code: 'post.not_found', details: {} }, 404));

    const result = await fetchPost({ apiBaseUrl: 'https://api.example.com', postId: 'missing', fetchFn });

    expect(result).toEqual({ status: 'not_found' });
  });

  it('네트워크 오류나 5xx 응답이면 unavailable을 반환한다', async () => {
    const failingFetch = vi.fn().mockRejectedValue(new Error('timeout'));
    const serverErrorFetch = vi.fn().mockResolvedValue(new Response('error', { status: 503 }));

    expect(await fetchPost({ apiBaseUrl: 'https://api.example.com', postId: 'p1', fetchFn: failingFetch })).toEqual({
      status: 'unavailable',
    });
    expect(await fetchPost({ apiBaseUrl: 'https://api.example.com', postId: 'p1', fetchFn: serverErrorFetch })).toEqual({
      status: 'unavailable',
    });
  });

  it('전체 글 목록을 cursor를 따라 끝까지 수집한다', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ posts: [makeListItem('p1')], nextCursor: 'c2' }))
      .mockResolvedValueOnce(jsonResponse({ posts: [makeListItem('p2')], nextCursor: null }));

    const posts = await fetchAllPosts({ apiBaseUrl: 'https://api.example.com', fetchFn });

    expect(posts?.map((post) => post.postId)).toEqual(['p1', 'p2']);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('첫 페이지 요청이 실패하면 null을 반환한다', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('fail', { status: 500 }));

    expect(await fetchAllPosts({ apiBaseUrl: 'https://api.example.com', fetchFn })).toBeNull();
  });

  it('중복 cursor가 내려오면 무한 루프 없이 수집을 종료한다', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ posts: [makeListItem('p1')], nextCursor: 'same' }))
      .mockResolvedValueOnce(jsonResponse({ posts: [makeListItem('p2')], nextCursor: 'same' }));

    const posts = await fetchAllPosts({ apiBaseUrl: 'https://api.example.com', fetchFn });

    expect(posts?.map((post) => post.postId)).toEqual(['p1', 'p2']);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
});
