import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type TestingModule } from '@nestjs/testing';
import { type PostQuery } from '@contexts/library/application/ports';
import { PostSummary, SourceFingerprint, type PostRepository, type PostSummaryRepository } from '@contexts/library/domain';
import { type SourceRepository } from '@contexts/library/domain';
import { POST_QUERY, POST_REPOSITORY, POST_SUMMARY_REPOSITORY } from '@contexts/library/library.di-tokens';
import { PostSummaryPgDrizzleRepository } from '@contexts/library/infrastructure/persistence/postgres-drizzle/post-summary.pg-drizzle.repository';
import { SOURCE_REPOSITORY } from '@contexts/library/library.di-tokens';
import { type SourceEmbeddingRepository, SOURCE_EMBEDDING_REPOSITORY } from '@contexts/ingestion/ingestion.di-tokens';
import { SourcePgDrizzleRepository } from '@contexts/library/infrastructure/persistence/postgres-drizzle/source.pg-drizzle.repository';
import { PostPgDrizzleRepository } from '@contexts/library/infrastructure/persistence/postgres-drizzle/post.pg-drizzle.repository';
import { PostPgDrizzleQuery } from '@contexts/library/infrastructure/persistence/postgres-drizzle/post.pg-drizzle.query';
import { SourceEmbeddingPgDrizzleRepository } from '@contexts/ingestion/infrastructure/persistence/postgres-drizzle/source-embedding.pg-drizzle.repository';
import { buildPost } from '../../../support/domains/fixtures/post.fixture';
import { buildSource } from '../../../support/domains/fixtures/source.fixture';
import { buildSourceEmbedding, VALID_EMBEDDING } from '../../../support/domains/fixtures/source-embedding.fixture';
import { setupPostgresTestingModule } from '../support/setup-postgres-testing-module';

describe('PostPgDrizzleQuery', () => {
  let testingModule: TestingModule;
  let postQuery: PostQuery;
  let posts: PostRepository;
  let sources: SourceRepository;
  let sourceEmbeddings: SourceEmbeddingRepository;
  let summaries: PostSummaryRepository;

  beforeAll(async () => {
    testingModule = await setupPostgresTestingModule([
      { provide: SOURCE_REPOSITORY, useClass: SourcePgDrizzleRepository },
      { provide: POST_REPOSITORY, useClass: PostPgDrizzleRepository },
      { provide: POST_QUERY, useClass: PostPgDrizzleQuery },
      { provide: SOURCE_EMBEDDING_REPOSITORY, useClass: SourceEmbeddingPgDrizzleRepository },
      { provide: POST_SUMMARY_REPOSITORY, useClass: PostSummaryPgDrizzleRepository },
    ]);
    postQuery = testingModule.get<PostQuery>(POST_QUERY);
    posts = testingModule.get<PostRepository>(POST_REPOSITORY);
    sources = testingModule.get<SourceRepository>(SOURCE_REPOSITORY);
    sourceEmbeddings = testingModule.get<SourceEmbeddingRepository>(SOURCE_EMBEDDING_REPOSITORY);
    summaries = testingModule.get<PostSummaryRepository>(POST_SUMMARY_REPOSITORY);
  });

  afterAll(async () => {
    await testingModule.close();
  });

  it('post를 source body와 함께 id로 조회한다', async () => {
    const source = await sources.insert(
      buildSource({
        externalSourceId: 'Notes/post-query-get.md',
        content: '# 조회 테스트 본문',
        title: '조회 테스트',
      }),
    );
    const post = buildPost({ sourceId: source.id, title: '조회 테스트' });
    await posts.insert(post);

    const result = await postQuery.find({ id: post.id });

    expect(result).toMatchObject({
      postId: post.id,
      sourceId: source.id,
      title: '조회 테스트',
      viewCount: 0,
      body: '# 조회 테스트 본문',
    });
  });

  it('존재하지 않는 id는 null을 반환한다', async () => {
    const result = await postQuery.find({ id: 'non-existent-id' });

    expect(result).toBeNull();
  });

  it('viewCount 증가 후 getById가 갱신된 값을 반환한다', async () => {
    const source = await sources.insert(buildSource({ externalSourceId: 'Notes/post-query-viewcount.md' }));
    const post = buildPost({ sourceId: source.id });
    await posts.insert(post);

    post.incrementViewCount();
    await posts.update(post);

    const result = await postQuery.find({ id: post.id });

    expect(result?.viewCount).toBe(1);
  });

  it('post 목록을 페이지네이션으로 반환한다', async () => {
    const source1 = await sources.insert(buildSource({ externalSourceId: 'Notes/post-query-paginate-1.md' }));
    const source2 = await sources.insert(buildSource({ externalSourceId: 'Notes/post-query-paginate-2.md' }));
    const post1 = buildPost({ sourceId: source1.id });
    const post2 = buildPost({ sourceId: source2.id });
    await posts.insert(post1);
    await posts.insert(post2);

    const { posts: result } = await postQuery.paginate({
      limit: 20,
      cursor: null,
      project: null,
    });

    const ids = result.map((p) => p.postId);
    expect(ids).toContain(post1.id);
    expect(ids).toContain(post2.id);
  });

  describe('paginate — cursor pagination', () => {
    it('limit보다 많은 포스트가 있으면 nextCursor를 반환한다', async () => {
      const s1 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-1.md' }));
      const s2 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-2.md' }));
      const s3 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-3.md' }));
      await posts.insert(buildPost({ sourceId: s1.id }));
      await posts.insert(buildPost({ sourceId: s2.id }));
      await posts.insert(buildPost({ sourceId: s3.id }));

      const { posts: result, nextCursor } = await postQuery.paginate({
        limit: 2,
        cursor: null,
        project: null,
      });

      expect(result).toHaveLength(2);
      expect(nextCursor).not.toBeNull();
    });

    it('nextCursor로 다음 페이지를 가져온다', async () => {
      const s1 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-page-1.md' }));
      const s2 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-page-2.md' }));
      const s3 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-page-3.md' }));
      const post1 = buildPost({ sourceId: s1.id });
      const post2 = buildPost({ sourceId: s2.id });
      const post3 = buildPost({ sourceId: s3.id });
      await posts.insert(post1);
      await posts.insert(post2);
      await posts.insert(post3);

      const firstPage = await postQuery.paginate({ limit: 2, cursor: null, project: null });
      const secondPage = await postQuery.paginate({
        limit: 2,
        cursor: firstPage.nextCursor!,
        project: null,
      });

      const firstIds = firstPage.posts.map((p) => p.postId);
      const secondIds = secondPage.posts.map((p) => p.postId);
      expect(firstIds).toHaveLength(2);
      expect(secondIds.length).toBeGreaterThanOrEqual(1);
      expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
    });

    it('마지막 포스트 이후의 cursor로 조회하면 nextCursor가 null이다', async () => {
      const s1 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-last-1.md' }));
      await posts.insert(buildPost({ sourceId: s1.id }));

      const veryOldCursor = { id: '00000000-0000-0000-0000-000000000000' };
      const { posts: result, nextCursor } = await postQuery.paginate({
        limit: 10,
        cursor: veryOldCursor,
        project: null,
      });

      expect(result).toHaveLength(0);
      expect(nextCursor).toBeNull();
    });

    it('cursor와 동일한 id를 가진 포스트는 결과에서 제외된다', async () => {
      const s1 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-tie-1.md' }));
      const post1 = buildPost({ sourceId: s1.id });
      await posts.insert(post1);

      const { posts: saved } = await postQuery.paginate({
        limit: 100,
        cursor: null,
        project: null,
      });
      const savedPost1 = saved.find((p) => p.postId === post1.id)!;
      const cursor = { id: savedPost1.postId };

      const { posts: result } = await postQuery.paginate({ limit: 10, cursor, project: null });

      const ids = result.map((p) => p.postId);
      expect(ids).not.toContain(post1.id);
    });

    it('cursor 없이 호출하면 최신순으로 첫 페이지를 반환한다', async () => {
      const s1 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-order-1.md' }));
      const s2 = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-cursor-order-2.md' }));
      const post1 = buildPost({ sourceId: s1.id });
      const post2 = buildPost({ sourceId: s2.id });
      await posts.insert(post1);
      await posts.insert(post2);

      const { posts: result } = await postQuery.paginate({
        limit: 2,
        cursor: null,
        project: null,
      });

      const ids = result.map((p) => p.postId);
      expect(ids).toContain(post1.id);
      expect(ids).toContain(post2.id);
    });
  });

  describe('search', () => {
    it('title이 일치하는 post를 반환한다', async () => {
      const source1 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-trgm-match.md',
          title: 'TypeScript 입문 가이드',
        }),
      );
      const source2 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-trgm-nomatch.md',
          title: '파이썬 데이터 분석',
        }),
      );
      const matchingPost = buildPost({
        sourceId: source1.id,
        title: 'TypeScript 입문 가이드',
      });
      const unrelatedPost = buildPost({
        sourceId: source2.id,
        title: '파이썬 데이터 분석',
      });
      await posts.insert(matchingPost);
      await posts.insert(unrelatedPost);

      const { posts: result } = await postQuery.search({
        query: 'TypeScript',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const ids = result.map((p) => p.postId);
      expect(ids).toContain(matchingPost.id);
      expect(ids).not.toContain(unrelatedPost.id);
    });

    it('오타가 포함된 query로도 유사한 title을 가진 post를 반환한다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-trgm-typo.md',
          title: 'TypeScript 입문 가이드',
        }),
      );
      const post = buildPost({
        sourceId: source.id,
        title: 'TypeScript 입문 가이드',
      });
      await posts.insert(post);

      const { posts: result } = await postQuery.search({
        query: 'TypeScirpt',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const ids = result.map((p) => p.postId);
      expect(ids).toContain(post.id);
    });

    it('짧은 query가 긴 title의 일부 단어와 일치하면 post를 반환한다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-trgm-word.md',
          title: '소켓은 애플리케이션 계층과 전송계층간의 인터페이스이다',
        }),
      );
      const post = buildPost({
        sourceId: source.id,
        title: '소켓은 애플리케이션 계층과 전송계층간의 인터페이스이다',
      });
      await posts.insert(post);

      const { posts: result } = await postQuery.search({
        query: '소켓',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const ids = result.map((p) => p.postId);
      expect(ids).toContain(post.id);
    });

    it('유사도 높은 순서로 결과를 반환한다', async () => {
      const source1 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-trgm-order-1.md',
          title: 'TypeScript',
        }),
      );
      const source2 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-trgm-order-2.md',
          title: 'TypeScript 입문 가이드 완벽 정리',
        }),
      );
      const exactPost = buildPost({
        sourceId: source1.id,
        title: 'TypeScript',
      });
      const partialPost = buildPost({
        sourceId: source2.id,
        title: 'TypeScript 입문 가이드 완벽 정리',
      });
      await posts.insert(exactPost);
      await posts.insert(partialPost);

      const { posts: result } = await postQuery.search({
        query: 'TypeScript',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const ids = result.map((p) => p.postId);
      expect(ids.indexOf(exactPost.id)).toBeLessThan(ids.indexOf(partialPost.id));
    });

    it('검색 결과를 nextCursor로 다음 페이지 조회한다', async () => {
      const s1 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-search-cursor-1.md',
          title: 'TypeScript A',
        }),
      );
      const s2 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-search-cursor-2.md',
          title: 'TypeScript B',
        }),
      );
      const s3 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-search-cursor-3.md',
          title: 'TypeScript C',
        }),
      );
      await posts.insert(buildPost({ sourceId: s1.id, title: 'TypeScript A' }));
      await posts.insert(buildPost({ sourceId: s2.id, title: 'TypeScript B' }));
      await posts.insert(buildPost({ sourceId: s3.id, title: 'TypeScript C' }));

      const firstPage = await postQuery.search({
        query: 'TypeScript',
        limit: 2,
        cursor: null,
        queryEmbedding: null,
      });
      const secondPage = await postQuery.search({
        query: 'TypeScript',
        limit: 2,
        cursor: firstPage.nextCursor!,
        queryEmbedding: null,
      });

      const firstIds = firstPage.posts.map((p) => p.postId);
      const secondIds = secondPage.posts.map((p) => p.postId);
      expect(firstPage.nextCursor?.score).toEqual(expect.any(Number));
      expect(firstIds).toHaveLength(2);
      expect(secondIds.length).toBeGreaterThanOrEqual(1);
      expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
    });

    it('content이 일치하는 post를 title 검색어 없이도 반환한다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-content-match.md',
          content: '이 문서는 리액트훅에 대한 심화 설명을 담고 있다',
          title: '프론트엔드 스터디 노트',
        }),
      );
      const post = buildPost({
        sourceId: source.id,
        title: '프론트엔드 스터디 노트',
      });
      await posts.insert(post);

      const { posts: result } = await postQuery.search({
        query: '리액트훅',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const ids = result.map((p) => p.postId);
      expect(ids).toContain(post.id);
    });

    // nocap: library-search-5
    it('title 일치가 content 일치보다 높은 순위로 반환된다', async () => {
      const titleSource = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-weight-title.md',
          content: '관련 없는 본문',
          title: '쿠버네티스',
        }),
      );
      const contentSource = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-weight-content.md',
          content: '쿠버네티스 클러스터 운영 경험을 공유합니다',
          title: '운영 회고',
        }),
      );
      const titleMatch = buildPost({
        sourceId: titleSource.id,
        title: '쿠버네티스',
      });
      const contentMatch = buildPost({
        sourceId: contentSource.id,
        title: '운영 회고',
      });
      await posts.insert(titleMatch);
      await posts.insert(contentMatch);

      const { posts: result } = await postQuery.search({
        query: '쿠버네티스',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const ids = result.map((p) => p.postId);
      expect(ids.indexOf(titleMatch.id)).toBeLessThan(ids.indexOf(contentMatch.id));
    });

    it('검색어에 일치하는 post가 없으면 빈 배열을 반환한다', async () => {
      const { posts: result } = await postQuery.search({
        query: '일치하지않는쿼리xyz',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      expect(result).toHaveLength(0);
    });

    it('제목만 키워드 매치하고 임베딩이 없어도 하이브리드 쿼리에서 반환된다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-hybrid-fts-only.md',
          title: 'RustLang 동시성 모델',
        }),
      );
      const post = buildPost({
        sourceId: source.id,
        title: 'RustLang 동시성 모델',
      });
      await posts.insert(post);

      const { posts: result } = await postQuery.search({
        query: 'RustLang',
        limit: 20,
        cursor: null,
        queryEmbedding: VALID_EMBEDDING,
      });

      const ids = result.map((p) => p.postId);
      expect(ids).toContain(post.id);
    });

    // nocap: library-search-2
    it('키워드 겹침 없이 임베딩만 근접해도 하이브리드 쿼리에서 반환된다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-hybrid-vector-only.md',
          title: '완전히 무관한 제목',
        }),
      );
      const post = buildPost({
        sourceId: source.id,
        title: '완전히 무관한 제목',
      });
      await posts.insert(post);
      const queryEmbedding = Array.from({ length: 1024 }, () => 1);
      await sourceEmbeddings.upsert(
        buildSourceEmbedding({
          sourceId: source.id,
          chunks: [
            {
              chunkIndex: 0,
              chunkContent: 'chunk content',
              embedding: Array.from({ length: 1024 }, () => 1),
            },
          ],
        }),
      );

      const { posts: result } = await postQuery.search({
        query: '없는키워드zzz',
        limit: 20,
        cursor: null,
        queryEmbedding,
      });

      const ids = result.map((p) => p.postId);
      expect(ids).toContain(post.id);
    });

    // nocap: library-search-2
    it('FTS와 벡터 둘 다 강한 post가 하나만 강한 post보다 상위 순위로 반환된다', async () => {
      const bothSource = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-hybrid-rrf-both.md',
          title: 'GraphQL 스키마 설계',
        }),
      );
      const ftsOnlySource = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-hybrid-rrf-fts-only.md',
          title: 'GraphQL 스키마 설계',
        }),
      );
      const bothPost = buildPost({
        sourceId: bothSource.id,
        title: 'GraphQL 스키마 설계',
      });
      const ftsOnlyPost = buildPost({
        sourceId: ftsOnlySource.id,
        title: 'GraphQL 스키마 설계',
      });
      await posts.insert(bothPost);
      await posts.insert(ftsOnlyPost);
      const queryEmbedding = Array.from({ length: 1024 }, () => 1);
      await sourceEmbeddings.upsert(
        buildSourceEmbedding({
          sourceId: bothSource.id,
          chunks: [
            {
              chunkIndex: 0,
              chunkContent: 'chunk content',
              embedding: Array.from({ length: 1024 }, () => 1),
            },
          ],
        }),
      );
      await sourceEmbeddings.upsert(
        buildSourceEmbedding({
          sourceId: ftsOnlySource.id,
          chunks: [
            {
              chunkIndex: 0,
              chunkContent: 'chunk content',
              embedding: Array.from({ length: 1024 }, () => -1),
            },
          ],
        }),
      );

      const { posts: result } = await postQuery.search({
        query: 'GraphQL',
        limit: 20,
        cursor: null,
        queryEmbedding,
      });

      const ids = result.map((p) => p.postId);
      expect(ids.indexOf(bothPost.id)).toBeLessThan(ids.indexOf(ftsOnlyPost.id));
    });

    // nocap: library-search-5
    it('제목 매치 keyword-only가 본문 매치 both보다 상위 순위로 반환된다', async () => {
      const titleOnlySource = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-title-boost-title-only.md',
          title: '완전탐색알고리즘 정리',
        }),
      );
      const contentBothSource = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-title-boost-content-both.md',
          content: '# 완전탐색알고리즘 설명',
          title: '무관한 제목',
        }),
      );
      const titleOnlyPost = buildPost({
        sourceId: titleOnlySource.id,
        title: '완전탐색알고리즘 정리',
      });
      const contentBothPost = buildPost({
        sourceId: contentBothSource.id,
        title: '무관한 제목',
      });
      await posts.insert(titleOnlyPost);
      await posts.insert(contentBothPost);
      const queryEmbedding = Array.from({ length: 1024 }, () => 1);
      await sourceEmbeddings.upsert(
        buildSourceEmbedding({
          sourceId: contentBothSource.id,
          chunks: [
            {
              chunkIndex: 0,
              chunkContent: 'chunk content',
              embedding: Array.from({ length: 1024 }, () => 1),
            },
          ],
        }),
      );

      const { posts: result } = await postQuery.search({
        query: '완전탐색알고리즘',
        limit: 20,
        cursor: null,
        queryEmbedding,
      });

      const ids = result.map((p) => p.postId);
      expect(ids.indexOf(titleOnlyPost.id)).toBeLessThan(ids.indexOf(contentBothPost.id));
    });

    it('본문에 검색어가 그대로 있으면 앞뒤 문맥이 포함된 snippet을 반환한다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-snippet-content-match.md',
          content:
            '이 문서는 자료구조와 알고리즘 전반을 폭넓게 다루는 종합 안내서이며 여러 예제와 함께 기본 개념부터 차근차근 설명한다. 그 중에서도 이진탐색트리는 삽입과 삭제, 조회가 모두 효율적인 자료구조로 널리 쓰인다. 실제 구현 예제도 함께 살펴본다.',
          title: '자료구조 정리',
        }),
      );
      const post = buildPost({ sourceId: source.id, title: '자료구조 정리' });
      await posts.insert(post);

      const { posts: result } = await postQuery.search({
        query: '이진탐색트리',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const found = result.find((p) => p.postId === post.id);
      expect(found?.snippet).not.toBeNull();
      expect(found?.snippet?.toLowerCase()).toContain('이진탐색트리');
      expect(found?.snippet?.startsWith('...')).toBe(true);
      expect(found?.snippet?.endsWith('...')).toBe(true);
    });

    it('제목만 매치하고 본문에 검색어가 그대로 없으면 snippet이 null이다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-snippet-no-content-match.md',
          content: '이 글은 다른 주제를 다루는 본문이다.',
          title: '자바스크립트클로저정리',
        }),
      );
      const post = buildPost({
        sourceId: source.id,
        title: '자바스크립트클로저정리',
      });
      await posts.insert(post);

      const { posts: result } = await postQuery.search({
        query: '자바스크립트클로저정리',
        limit: 20,
        cursor: null,
        queryEmbedding: null,
      });

      const found = result.find((p) => p.postId === post.id);
      expect(found?.snippet).toBeNull();
    });

    it('semantic-only 매치는 snippet이 null이다', async () => {
      const source = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-snippet-semantic-only.md',
          content: '완전히 무관한 본문 내용이다.',
          title: '무관한 제목',
        }),
      );
      const post = buildPost({ sourceId: source.id, title: '무관한 제목' });
      await posts.insert(post);
      const queryEmbedding = Array.from({ length: 1024 }, () => 1);
      await sourceEmbeddings.upsert(
        buildSourceEmbedding({
          sourceId: source.id,
          chunks: [
            {
              chunkIndex: 0,
              chunkContent: 'chunk content',
              embedding: Array.from({ length: 1024 }, () => 1),
            },
          ],
        }),
      );

      const { posts: result } = await postQuery.search({
        query: '없는키워드zzz',
        limit: 20,
        cursor: null,
        queryEmbedding,
      });

      const found = result.find((p) => p.postId === post.id);
      expect(found?.matchReason).toBe('semantic');
      expect(found?.snippet).toBeNull();
    });

    it('하이브리드 검색 결과를 nextCursor로 다음 페이지 조회한다', async () => {
      const hs1 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-hybrid-cursor-1.md',
          title: 'Kotlin A',
        }),
      );
      const hs2 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-hybrid-cursor-2.md',
          title: 'Kotlin B',
        }),
      );
      const hs3 = await sources.insert(
        buildSource({
          externalSourceId: 'Notes/pq-hybrid-cursor-3.md',
          title: 'Kotlin C',
        }),
      );
      await posts.insert(buildPost({ sourceId: hs1.id, title: 'Kotlin A' }));
      await posts.insert(buildPost({ sourceId: hs2.id, title: 'Kotlin B' }));
      await posts.insert(buildPost({ sourceId: hs3.id, title: 'Kotlin C' }));
      const queryEmbedding = Array.from({ length: 1024 }, () => 1);

      const firstPage = await postQuery.search({
        query: 'Kotlin',
        limit: 2,
        cursor: null,
        queryEmbedding,
      });
      const secondPage = await postQuery.search({
        query: 'Kotlin',
        limit: 2,
        cursor: firstPage.nextCursor!,
        queryEmbedding,
      });

      const firstIds = firstPage.posts.map((p) => p.postId);
      const secondIds = secondPage.posts.map((p) => p.postId);
      expect(firstPage.nextCursor?.score).toEqual(expect.any(Number));
      expect(firstIds).toHaveLength(2);
      expect(secondIds.length).toBeGreaterThanOrEqual(1);
      expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
    });
  });

  describe('요약', () => {
    const FINISHED_AT = new Date('2026-11-22T00:00:00Z');

    it('요약이 없으면 준비 중을 돌려준다', async () => {
      const source = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-summary-none.md' }));
      await posts.insert(buildPost({ sourceId: source.id }));

      const result = await postQuery.find({ id: source.id });

      expect(result?.summary).toEqual({ kind: 'pending' });
    });

    it('완료한 요약은 문장과 모델을 돌려준다', async () => {
      const source = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-summary-completed.md' }));
      await posts.insert(buildPost({ sourceId: source.id }));
      await summaries.upsert(
        PostSummary.complete({
          postId: source.id,
          kind: 'informative',
          fingerprint: SourceFingerprint.of('fingerprint-1'),
          sentences: ['첫 문장임', '둘째 문장임'],
          model: 'claude-haiku-5-5',
          finishedAt: FINISHED_AT,
        }),
      );

      const result = await postQuery.find({ id: source.id });

      expect(result?.summary).toEqual({ kind: 'completed', sentences: ['첫 문장임', '둘째 문장임'], model: 'claude-haiku-5-5' });
    });

    // nocap: library-summary-9
    it('상세는 정보형 요약을, 목록과 검색은 안내형 요약을 돌려준다', async () => {
      const source = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-summary-list.md', title: 'Outbox 요약 목록' }));
      await posts.insert(buildPost({ sourceId: source.id }));
      await summaries.upsert(
        PostSummary.fail({
          postId: source.id,
          kind: 'informative',
          fingerprint: SourceFingerprint.of('fingerprint-1'),
          finishedAt: FINISHED_AT,
        }),
      );
      await summaries.upsert(
        PostSummary.complete({
          postId: source.id,
          kind: 'indicative',
          fingerprint: SourceFingerprint.of('fingerprint-1'),
          sentences: ['안내 문장임'],
          model: 'claude-haiku-5-5',
          finishedAt: FINISHED_AT,
        }),
      );

      const found = await postQuery.find({ id: source.id });
      const listed = await postQuery.paginate({ limit: 100, cursor: null, project: null });
      const searched = await postQuery.search({ query: 'Outbox 요약 목록', limit: 20, cursor: null, queryEmbedding: null });

      const indicative = { kind: 'completed', sentences: ['안내 문장임'], model: 'claude-haiku-5-5' };
      expect(found?.summary).toEqual({ kind: 'failed' });
      expect(listed.posts.find((post) => post.postId === source.id)?.summary).toEqual(indicative);
      expect(searched.posts.find((post) => post.postId === source.id)?.summary).toEqual(indicative);
    });

    it('안내형 요약이 없으면 목록과 검색은 준비 중을 돌려준다', async () => {
      const source = await sources.insert(
        buildSource({ externalSourceId: 'Notes/pq-summary-informative-only.md', title: 'Informative 요약 목록' }),
      );
      await posts.insert(buildPost({ sourceId: source.id }));
      await summaries.upsert(
        PostSummary.complete({
          postId: source.id,
          kind: 'informative',
          fingerprint: SourceFingerprint.of('fingerprint-1'),
          sentences: ['정보 문장임'],
          model: 'claude-haiku-5-5',
          finishedAt: FINISHED_AT,
        }),
      );

      const listed = await postQuery.paginate({ limit: 100, cursor: null, project: null });
      const searched = await postQuery.search({ query: 'Informative 요약 목록', limit: 20, cursor: null, queryEmbedding: null });

      expect(listed.posts.find((post) => post.postId === source.id)?.summary).toEqual({ kind: 'pending' });
      expect(searched.posts.find((post) => post.postId === source.id)?.summary).toEqual({ kind: 'pending' });
    });
  });

  describe('시리즈', () => {
    async function insertSeriesSource(params: { slug: string; series: string; order: number; title: string; publish: boolean }) {
      const source = await sources.insert(
        buildSource({
          externalSourceId: `Notes/pq-series-${params.slug}.md`,
          title: params.title,
          frontmatter: { series: params.series, series_order: params.order },
        }),
      );
      if (params.publish) await posts.insert(buildPost({ sourceId: source.id }));

      return source.id;
    }

    it('상세는 같은 시리즈의 발행된 post를 series_order 차례로 돌려준다', async () => {
      const second = await insertSeriesSource({ slug: 'detail-2', series: 'PQ 상세', order: 2, title: '둘째 편', publish: true });
      const first = await insertSeriesSource({ slug: 'detail-1', series: 'PQ 상세', order: 1, title: '첫째 편', publish: true });
      await insertSeriesSource({ slug: 'detail-3', series: 'PQ 상세', order: 3, title: '셋째 편', publish: false });

      const result = await postQuery.find({ id: second });

      expect(result?.series).toEqual({
        name: 'PQ 상세',
        position: 2,
        total: 2,
        posts: [
          { postId: first, title: '첫째 편' },
          { postId: second, title: '둘째 편' },
        ],
      });
    });

    it('상세는 시리즈가 없으면 null을 돌려준다', async () => {
      const source = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-series-none.md' }));
      await posts.insert(buildPost({ sourceId: source.id }));

      const result = await postQuery.find({ id: source.id });

      expect(result?.series).toBeNull();
    });

    it('목록은 post마다 발행된 post 안의 시리즈 자리를 돌려준다', async () => {
      const second = await insertSeriesSource({ slug: 'list-2', series: 'PQ 목록', order: 2, title: '둘째 편', publish: true });
      const first = await insertSeriesSource({ slug: 'list-1', series: 'PQ 목록', order: 1, title: '첫째 편', publish: true });
      await insertSeriesSource({ slug: 'list-3', series: 'PQ 목록', order: 3, title: '셋째 편', publish: false });
      const plain = await sources.insert(buildSource({ externalSourceId: 'Notes/pq-series-list-plain.md' }));
      await posts.insert(buildPost({ sourceId: plain.id }));

      const { posts: listed } = await postQuery.paginate({ limit: 100, cursor: null, project: null });
      const seriesOf = (postId: string) => listed.find((post) => post.postId === postId)?.series;

      expect(seriesOf(first)).toEqual({ name: 'PQ 목록', position: 1, total: 2 });
      expect(seriesOf(second)).toEqual({ name: 'PQ 목록', position: 2, total: 2 });
      expect(seriesOf(plain.id)).toBeNull();
    });
  });

  describe('paginate — 게시 순서', () => {
    it('먼저 올린 source라도 나중에 게시하면 목록 앞에 온다', async () => {
      const uploadedFirst = await sources.insert(
        buildSource({ externalSourceId: 'Notes/pq-publish-uploaded-first.md', frontmatter: { project: 'pq-publish-order' } }),
      );
      const uploadedLater = await sources.insert(
        buildSource({ externalSourceId: 'Notes/pq-publish-uploaded-later.md', frontmatter: { project: 'pq-publish-order' } }),
      );
      await posts.insert(buildPost({ sourceId: uploadedLater.id }));
      await posts.insert(buildPost({ sourceId: uploadedFirst.id }));

      const firstPage = await postQuery.paginate({ limit: 1, cursor: null, project: 'pq-publish-order' });
      const secondPage = await postQuery.paginate({ limit: 1, cursor: firstPage.nextCursor, project: 'pq-publish-order' });

      expect(firstPage.posts.map((post) => post.postId)).toEqual([uploadedFirst.id]);
      expect(secondPage.posts.map((post) => post.postId)).toEqual([uploadedLater.id]);
    });
  });

  describe('관련 프로젝트', () => {
    async function insertProjectSource(params: { slug: string; project: string | null; publish?: boolean }) {
      const source = await sources.insert(
        buildSource({
          externalSourceId: `Notes/pq-project-${params.slug}.md`,
          frontmatter: params.project === null ? {} : { project: params.project },
        }),
      );
      if (params.publish ?? true) await posts.insert(buildPost({ sourceId: source.id }));

      return source.id;
    }

    it('상세와 목록은 저장된 관련 프로젝트를 돌려준다', async () => {
      const related = await insertProjectSource({ slug: 'returned', project: 'pq-returned' });
      const plain = await insertProjectSource({ slug: 'returned-none', project: null });

      const detail = await postQuery.find({ id: related });
      const { posts: listed } = await postQuery.paginate({ limit: 100, cursor: null, project: null });
      const projectOf = (postId: string) => listed.find((post) => post.postId === postId)?.project;

      expect(detail?.project).toBe('pq-returned');
      expect(projectOf(related)).toBe('pq-returned');
      expect(projectOf(plain)).toBeNull();
    });

    it('목록에 프로젝트를 주면 그 프로젝트와 관련된 발행된 post만 최신순으로 돌려준다', async () => {
      const older = await insertProjectSource({ slug: 'filter-1', project: 'pq-filter' });
      await insertProjectSource({ slug: 'filter-other', project: 'pq-filter-other' });
      await insertProjectSource({ slug: 'filter-none', project: null });
      const newer = await insertProjectSource({ slug: 'filter-2', project: 'pq-filter' });
      await insertProjectSource({ slug: 'filter-draft', project: 'pq-filter', publish: false });

      const result = await postQuery.paginate({ limit: 100, cursor: null, project: 'pq-filter' });

      expect(result.posts.map((post) => post.postId)).toEqual([newer, older]);
      expect(result.nextCursor).toBeNull();
    });

    it('프로젝트로 거른 목록의 다음 페이지도 그 프로젝트 안에서 이어진다', async () => {
      const first = await insertProjectSource({ slug: 'page-1', project: 'pq-page' });
      await insertProjectSource({ slug: 'page-other-1', project: 'pq-page-other' });
      const second = await insertProjectSource({ slug: 'page-2', project: 'pq-page' });
      await insertProjectSource({ slug: 'page-other-2', project: 'pq-page-other' });
      const third = await insertProjectSource({ slug: 'page-3', project: 'pq-page' });

      const firstPage = await postQuery.paginate({ limit: 2, cursor: null, project: 'pq-page' });
      const secondPage = await postQuery.paginate({ limit: 2, cursor: firstPage.nextCursor, project: 'pq-page' });

      expect(firstPage.posts.map((post) => post.postId)).toEqual([third, second]);
      expect(secondPage.posts.map((post) => post.postId)).toEqual([first]);
      expect(secondPage.nextCursor).toBeNull();
    });
  });

  describe('count', () => {
    it('post를 저장하면 전체 갯수가 증가한다', async () => {
      const before = await postQuery.count();
      const source = await sources.insert(buildSource({ externalSourceId: 'Notes/post-query-count.md' }));
      await posts.insert(buildPost({ sourceId: source.id }));

      const after = await postQuery.count();

      expect(after).toBe(before + 1);
    });
  });

  describe('부제', () => {
    async function insertSubtitledSource(params: { slug: string; subtitle: string | null }) {
      const source = await sources.insert(
        buildSource({
          externalSourceId: `Notes/pq-subtitle-${params.slug}.md`,
          title: `Kestrel 부제 ${params.slug}`,
          frontmatter: params.subtitle === null ? {} : { 'sub-title': params.subtitle },
        }),
      );
      await posts.insert(buildPost({ sourceId: source.id }));

      return source.id;
    }

    it('상세와 목록은 저장된 부제를 돌려준다', async () => {
      const subtitled = await insertSubtitledSource({ slug: 'returned', subtitle: '빈 조회 줄이기' });
      const plain = await insertSubtitledSource({ slug: 'returned-none', subtitle: null });

      const detail = await postQuery.find({ id: subtitled });
      const { posts: listed } = await postQuery.paginate({ limit: 100, cursor: null, project: null });
      const subtitleOf = (postId: string) => listed.find((post) => post.postId === postId)?.subtitle;

      expect(detail?.subtitle).toBe('빈 조회 줄이기');
      expect(subtitleOf(subtitled)).toBe('빈 조회 줄이기');
      expect(subtitleOf(plain)).toBeNull();
    });

    it.each([
      ['키워드 검색', 'fts', null],
      ['하이브리드 검색', 'hybrid', VALID_EMBEDDING],
    ])('%s 결과도 부제를 돌려준다', async (_label, slug, queryEmbedding) => {
      const subtitled = await insertSubtitledSource({ slug, subtitle: '검색에도 보이는 부제' });

      const { posts: found } = await postQuery.search({ query: 'Kestrel', limit: 100, cursor: null, queryEmbedding });

      expect(found.find((post) => post.postId === subtitled)?.subtitle).toBe('검색에도 보이는 부제');
    });
  });
});
