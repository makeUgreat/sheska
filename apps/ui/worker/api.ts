import { PostApi, type PostListItemResponse, type PostResponse } from '@sheska/contract';

export type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export type FetchPostResult =
  { readonly status: 'ok'; readonly post: PostResponse } | { readonly status: 'not_found' } | { readonly status: 'unavailable' };

const DEFAULT_TIMEOUT_MS = 4_000;
const SITEMAP_PAGE_LIMIT = 100;
const DEFAULT_MAX_PAGES = 50;

async function fetchJson(url: string, fetchFn: FetchFn, timeoutMs: number): Promise<{ status: number; body: unknown } | null> {
  try {
    const response = await fetchFn(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      return { status: response.status, body: null };
    }

    return { status: response.status, body: await response.json() };
  } catch {
    return null;
  }
}

export async function fetchPost({
  apiBaseUrl,
  postId,
  fetchFn = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: {
  apiBaseUrl: string;
  postId: string;
  fetchFn?: FetchFn;
  timeoutMs?: number;
}): Promise<FetchPostResult> {
  const url = `${apiBaseUrl}/posts/${encodeURIComponent(postId)}`;
  const result = await fetchJson(url, fetchFn, timeoutMs);
  if (!result) return { status: 'unavailable' };
  if (result.status === 404) return { status: 'not_found' };
  if (result.status < 200 || result.status >= 300) return { status: 'unavailable' };

  const parsed = PostApi.get.response.safeParse(result.body);
  if (!parsed.success) return { status: 'unavailable' };

  return { status: 'ok', post: parsed.data };
}

export async function fetchAllPosts({
  apiBaseUrl,
  fetchFn = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxPages = DEFAULT_MAX_PAGES,
}: {
  apiBaseUrl: string;
  fetchFn?: FetchFn;
  timeoutMs?: number;
  maxPages?: number;
}): Promise<PostListItemResponse[] | null> {
  const posts: PostListItemResponse[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | null = null;

  for (let page = 0; page < maxPages; page++) {
    const params = new URLSearchParams({ limit: String(SITEMAP_PAGE_LIMIT) });
    if (cursor) params.set('cursor', cursor);

    const result = await fetchJson(`${apiBaseUrl}/posts?${params.toString()}`, fetchFn, timeoutMs);
    if (!result || result.status < 200 || result.status >= 300) {
      return page === 0 ? null : posts;
    }

    const parsed = PostApi.list.response.safeParse(result.body);
    if (!parsed.success) {
      return page === 0 ? null : posts;
    }

    posts.push(...parsed.data.posts);
    const nextCursor = parsed.data.nextCursor;
    if (!nextCursor || seenCursors.has(nextCursor)) break;

    seenCursors.add(nextCursor);
    cursor = nextCursor;
  }

  return posts;
}
