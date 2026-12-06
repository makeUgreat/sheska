import { type Server } from 'node:http';
import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ConstraintViolationError, NotFoundError } from '@core/errors';
import { PublishPostUseCase } from '@contexts/library/application/use-cases/publish-post.use-case';
import { UnpublishPostUseCase } from '@contexts/library/application/use-cases/unpublish-post.use-case';
import { GetPostUseCase } from '@contexts/library/application/use-cases/get-post.use-case';
import { RecordPostViewUseCase } from '@contexts/library/application/use-cases/record-post-view.use-case';
import { ListPostViewsUseCase } from '@contexts/library/application/use-cases/list-post-views.use-case';
import { ListPostsUseCase } from '@contexts/library/application/use-cases/list-posts.use-case';
import { SearchPostsUseCase } from '@contexts/library/application/use-cases/search-posts.use-case';
import { CountPostsUseCase } from '@contexts/library/application/use-cases/count-posts.use-case';
import { LOGGER } from '@kernels/application';
import { PostsHttpController } from '@contexts/library/presentation/http/posts.http.controller';
import { HttpExceptionFilter } from '@platform/nest/filters/http-exception.filter';
import { DeclaredErrorCodesInterceptor } from '@platform/nest/interceptors/declared-error-codes.interceptor';
import { errorResponseSchema, PostApi } from '@sheska/contract';
import { encodeCursor } from '@kernels/presentation';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, type MockedFunction, vi } from 'vitest';

type PublishPostUseCaseMock = {
  execute: MockedFunction<PublishPostUseCase['execute']>;
};

type UnpublishPostUseCaseMock = {
  execute: MockedFunction<UnpublishPostUseCase['execute']>;
};

type GetPostUseCaseMock = {
  execute: MockedFunction<GetPostUseCase['execute']>;
};

type RecordPostViewUseCaseMock = {
  execute: MockedFunction<RecordPostViewUseCase['execute']>;
};

type ListPostViewsUseCaseMock = {
  execute: MockedFunction<ListPostViewsUseCase['execute']>;
};

type ListPostsUseCaseMock = {
  execute: MockedFunction<ListPostsUseCase['execute']>;
};

type SearchPostsUseCaseMock = {
  execute: MockedFunction<SearchPostsUseCase['execute']>;
};

type CountPostsUseCaseMock = {
  execute: MockedFunction<CountPostsUseCase['execute']>;
};

describe('PostsHttpController', () => {
  let app: INestApplication;
  let httpServer: Server;
  let publishPostUseCase: PublishPostUseCaseMock;
  let unpublishPostUseCase: UnpublishPostUseCaseMock;
  let getPostUseCase: GetPostUseCaseMock;
  let recordPostViewUseCase: RecordPostViewUseCaseMock;
  let listPostViewsUseCase: ListPostViewsUseCaseMock;
  let listPostsUseCase: ListPostsUseCaseMock;
  let searchPostsUseCase: SearchPostsUseCaseMock;
  let countPostsUseCase: CountPostsUseCaseMock;

  beforeEach(async () => {
    publishPostUseCase = { execute: vi.fn<PublishPostUseCase['execute']>() };
    unpublishPostUseCase = { execute: vi.fn<UnpublishPostUseCase['execute']>() };
    getPostUseCase = { execute: vi.fn<GetPostUseCase['execute']>() };
    recordPostViewUseCase = { execute: vi.fn<RecordPostViewUseCase['execute']>() };
    listPostViewsUseCase = { execute: vi.fn<ListPostViewsUseCase['execute']>() };
    listPostsUseCase = { execute: vi.fn<ListPostsUseCase['execute']>() };
    searchPostsUseCase = { execute: vi.fn<SearchPostsUseCase['execute']>() };
    countPostsUseCase = { execute: vi.fn<CountPostsUseCase['execute']>() };

    const testingModule = await Test.createTestingModule({
      controllers: [PostsHttpController],
      providers: [
        { provide: PublishPostUseCase, useValue: publishPostUseCase },
        { provide: UnpublishPostUseCase, useValue: unpublishPostUseCase },
        { provide: GetPostUseCase, useValue: getPostUseCase },
        { provide: RecordPostViewUseCase, useValue: recordPostViewUseCase },
        { provide: ListPostViewsUseCase, useValue: listPostViewsUseCase },
        { provide: ListPostsUseCase, useValue: listPostsUseCase },
        { provide: SearchPostsUseCase, useValue: searchPostsUseCase },
        { provide: CountPostsUseCase, useValue: countPostsUseCase },
        {
          provide: APP_INTERCEPTOR,
          useClass: DeclaredErrorCodesInterceptor,
        },
        {
          provide: LOGGER,
          useValue: {
            log: vi.fn(),
            error: vi.fn(),
            warn: vi.fn(),
            debug: vi.fn(),
          },
        },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }).compile();

    app = testingModule.createNestApplication();
    await app.init();
    httpServer = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /posts', () => {
    it('post를 게시하고 201 응답을 반환한다', async () => {
      const now = new Date('2026-01-01T00:00:00.000Z');
      publishPostUseCase.execute.mockResolvedValue({
        postId: 'post-1',
        sourceId: 'source-1',
        title: '테스트 포스트',
        viewCount: 0,
        createdAt: now,
        updatedAt: now,
      });

      const response = await request(httpServer).post('/posts').send({ sourceId: 'source-1' }).expect(201);

      PostApi.publish.response.parse(response.body);
      expect(response.body).toEqual({
        postId: 'post-1',
        sourceId: 'source-1',
        title: '테스트 포스트',
        viewCount: 0,
        summary: { status: 'pending' },
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
      expect(publishPostUseCase.execute).toHaveBeenCalledWith({
        sourceId: 'source-1',
      });
    });

    it('요청 body가 유효하지 않으면 400 응답을 반환하고 use case를 호출하지 않는다', async () => {
      const response = await request(httpServer).post('/posts').send({}).expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(publishPostUseCase.execute).not.toHaveBeenCalled();
    });

    it('source가 없으면 404 응답을 반환한다', async () => {
      publishPostUseCase.execute.mockRejectedValue(
        new NotFoundError({
          code: 'source.not_found',
          message: 'Source not found',
          details: {},
        }),
      );

      const response = await request(httpServer).post('/posts').send({ sourceId: 'non-existent' }).expect(404);

      expect(response.body).toEqual({
        code: 'source.not_found',
        message: 'Source not found',
        details: {},
      });
    });

    // nocap: library-post-1
    it('이미 게시된 source이면 409 응답을 반환한다', async () => {
      publishPostUseCase.execute.mockRejectedValue(
        new ConstraintViolationError({
          code: 'post.already_exists',
          message: 'A post for this source already exists',
          details: {},
        }),
      );

      const response = await request(httpServer).post('/posts').send({ sourceId: 'source-1' }).expect(409);

      expect(response.body).toEqual({
        code: 'post.already_exists',
        message: 'A post for this source already exists',
        details: {},
      });
    });

    it('예기치 못한 오류는 500 응답으로 마스킹한다', async () => {
      publishPostUseCase.execute.mockRejectedValue(new Error('DB connection lost'));

      const response = await request(httpServer).post('/posts').send({ sourceId: 'source-1' }).expect(500);

      expect(response.body).toEqual({
        code: 'internal.unexpected',
        message: 'Internal server error',
        details: {},
      });
    });
  });

  describe('DELETE /posts/:id', () => {
    it('post를 발행 취소하고 204 응답을 반환한다', async () => {
      unpublishPostUseCase.execute.mockResolvedValue(undefined);

      await request(httpServer).delete('/posts/post-1').expect(204);

      expect(unpublishPostUseCase.execute).toHaveBeenCalledWith({ postId: 'post-1' });
    });

    it('post가 없으면 404 응답을 반환한다', async () => {
      unpublishPostUseCase.execute.mockRejectedValue(
        new NotFoundError({
          code: 'post.not_found',
          message: 'Post not found',
          details: {},
        }),
      );

      const response = await request(httpServer).delete('/posts/non-existent').expect(404);

      expect(response.body).toEqual({
        code: 'post.not_found',
        message: 'Post not found',
        details: {},
      });
    });
  });

  describe('GET /posts', () => {
    it('포스트 목록과 nextCursor를 200 응답으로 반환한다', async () => {
      const now = new Date('2026-01-01T00:00:00.000Z');
      const cursorValue = { id: 'post-1' };
      listPostsUseCase.execute.mockResolvedValue({
        posts: [
          {
            postId: 'post-1',
            sourceId: 'source-1',
            title: '테스트 포스트',
            subtitle: '빈 조회 줄이기',
            viewCount: 0,
            summary: { kind: 'completed', sentences: ['첫 문장임', '둘째 문장임'], model: 'claude-haiku-5-5' },
            series: { name: 'RAG', position: 2, total: 5 },
            project: 'sheska',
            createdAt: now,
            updatedAt: now,
          },
        ],
        nextCursor: cursorValue,
      });

      const response = await request(httpServer).get('/posts').expect(200);
      const body = response.body as { posts: unknown[]; nextCursor: unknown };

      PostApi.list.response.parse(response.body);
      expect(body.posts).toEqual([
        {
          postId: 'post-1',
          sourceId: 'source-1',
          title: '테스트 포스트',
          subtitle: '빈 조회 줄이기',
          viewCount: 0,
          summary: { status: 'ready', lines: ['첫 문장임', '둘째 문장임'] },
          series: { name: 'RAG', position: 2, total: 5 },
          project: 'sheska',
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      ]);
      expect(typeof body.nextCursor).toBe('string');
      expect(listPostsUseCase.execute).toHaveBeenCalledWith({
        cursor: null,
        limit: 20,
        project: null,
      });
    });

    it('cursor 쿼리 파라미터를 디코딩하여 use case에 전달한다', async () => {
      const encodedCursor = Buffer.from(JSON.stringify({ id: 'post-1' })).toString('base64url');
      listPostsUseCase.execute.mockResolvedValue({
        posts: [],
        nextCursor: null,
      });

      await request(httpServer).get(`/posts?cursor=${encodedCursor}&limit=5`).expect(200);

      expect(listPostsUseCase.execute).toHaveBeenCalledWith({
        cursor: { id: 'post-1' },
        limit: 5,
        project: null,
      });
    });

    it('project 쿼리 파라미터를 앞뒤 공백을 지운 소문자로 use case에 전달한다', async () => {
      listPostsUseCase.execute.mockResolvedValue({
        posts: [],
        nextCursor: null,
      });

      await request(httpServer).get('/posts').query({ project: ' Sheska ' }).expect(200);

      expect(listPostsUseCase.execute).toHaveBeenCalledWith({
        cursor: null,
        limit: 20,
        project: 'sheska',
      });
    });

    it.each(['', '   '])('project 쿼리 파라미터가 비어 있으면(%j) 400 응답을 반환한다', async (project) => {
      const response = await request(httpServer).get('/posts').query({ project }).expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(listPostsUseCase.execute).not.toHaveBeenCalled();
    });

    it('유효하지 않은 limit이면 400 응답을 반환한다', async () => {
      const response = await request(httpServer).get('/posts?limit=-1').expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(listPostsUseCase.execute).not.toHaveBeenCalled();
    });

    it('limit이 100을 초과하면 400 응답을 반환한다', async () => {
      const response = await request(httpServer).get('/posts?limit=101').expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(listPostsUseCase.execute).not.toHaveBeenCalled();
    });

    it('유효하지 않은 cursor이면 400 응답을 반환한다', async () => {
      const response = await request(httpServer).get('/posts?cursor=not-a-cursor').expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(listPostsUseCase.execute).not.toHaveBeenCalled();
    });
  });

  describe('GET /posts/search', () => {
    it('query와 일치하는 post 목록과 nextCursor를 200으로 반환한다', async () => {
      const now = new Date('2026-01-01T00:00:00.000Z');
      const cursorValue = { id: 'post-1', score: 1 };
      searchPostsUseCase.execute.mockResolvedValue({
        posts: [
          {
            postId: 'post-1',
            subtitle: null,
            sourceId: 'source-1',
            title: 'TypeScript 입문',
            viewCount: 0,
            summary: { kind: 'pending' },
            createdAt: now,
            updatedAt: now,
            matchReason: 'both',
            similarity: 82,
            snippet: 'a highlighted excerpt',
          },
        ],
        nextCursor: cursorValue,
        semanticSearchApplied: true,
      });

      const response = await request(httpServer).get('/posts/search').query({ q: 'TypeScript' }).expect(200);
      const body = response.body as {
        posts: unknown[];
        nextCursor: unknown;
        semanticSearchApplied: boolean;
      };

      PostApi.search.response.parse(response.body);
      expect(body.posts).toEqual([
        {
          postId: 'post-1',
          subtitle: null,
          sourceId: 'source-1',
          title: 'TypeScript 입문',
          viewCount: 0,
          summary: { status: 'pending' },
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          matchReason: 'both',
          similarity: 82,
          snippet: 'a highlighted excerpt',
        },
      ]);
      expect(typeof body.nextCursor).toBe('string');
      expect(body.semanticSearchApplied).toBe(true);
      expect(searchPostsUseCase.execute).toHaveBeenCalledWith(
        {
          query: 'TypeScript',
          cursor: null,
          limit: 20,
        },
        expect.objectContaining({
          deadline: expect.objectContaining({
            deadlineAt: expect.any(Number) as number,
          }) as { deadlineAt: number },
        }),
      );
    });

    it('cursor와 limit 쿼리 파라미터를 디코딩하여 use case에 전달한다', async () => {
      const encodedCursor = Buffer.from(JSON.stringify({ id: 'post-1', score: 0.8 })).toString('base64url');
      searchPostsUseCase.execute.mockResolvedValue({
        posts: [],
        nextCursor: null,
        semanticSearchApplied: false,
      });

      await request(httpServer).get('/posts/search').query({ q: 'TypeScript', cursor: encodedCursor, limit: 5 }).expect(200);

      expect(searchPostsUseCase.execute).toHaveBeenCalledWith(
        {
          query: 'TypeScript',
          cursor: { id: 'post-1', score: 0.8 },
          limit: 5,
        },
        expect.objectContaining({
          deadline: expect.objectContaining({
            deadlineAt: expect.any(Number) as number,
          }) as { deadlineAt: number },
        }),
      );
    });

    it('score가 없는 cursor이면 400 응답을 반환한다', async () => {
      const cursorWithoutScore = Buffer.from(JSON.stringify({ id: 'post-1' })).toString('base64url');

      const response = await request(httpServer).get('/posts/search').query({ q: 'TypeScript', cursor: cursorWithoutScore }).expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(searchPostsUseCase.execute).not.toHaveBeenCalled();
    });

    it('q가 없으면 400 응답을 반환하고 use case를 호출하지 않는다', async () => {
      const response = await request(httpServer).get('/posts/search').expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(searchPostsUseCase.execute).not.toHaveBeenCalled();
    });

    it('q가 공백이면 400 응답을 반환하고 use case를 호출하지 않는다', async () => {
      const response = await request(httpServer).get('/posts/search').query({ q: '   ' }).expect(400);

      expect(response.body).toMatchObject({
        code: 'request.validation_failed',
      });
      expect(searchPostsUseCase.execute).not.toHaveBeenCalled();
    });

    it('q가 1자이면 검색 use case에 전달한다', async () => {
      searchPostsUseCase.execute.mockResolvedValue({
        posts: [],
        nextCursor: null,
        semanticSearchApplied: false,
      });

      await request(httpServer).get('/posts/search').query({ q: 'a' }).expect(200);

      expect(searchPostsUseCase.execute).toHaveBeenCalledWith(
        {
          query: 'a',
          cursor: null,
          limit: 20,
        },
        expect.objectContaining({
          deadline: expect.objectContaining({
            deadlineAt: expect.any(Number) as number,
          }) as { deadlineAt: number },
        }),
      );
    });

    it('예기치 못한 오류는 500 응답으로 마스킹한다', async () => {
      searchPostsUseCase.execute.mockRejectedValue(new Error('DB connection lost'));

      const response = await request(httpServer).get('/posts/search').query({ q: 'TypeScript' }).expect(500);

      expect(response.body).toEqual({
        code: 'internal.unexpected',
        message: 'Internal server error',
        details: {},
      });
    });
  });

  describe('GET /posts/count', () => {
    it('post의 전체 갯수를 200 응답으로 반환한다', async () => {
      countPostsUseCase.execute.mockResolvedValue(42);

      const response = await request(httpServer).get('/posts/count').expect(200);

      PostApi.count.response.parse(response.body);
      expect(response.body).toEqual({ count: 42 });
      expect(countPostsUseCase.execute).toHaveBeenCalledOnce();
    });

    it('예기치 못한 오류는 500 응답으로 마스킹한다', async () => {
      countPostsUseCase.execute.mockRejectedValue(new Error('DB connection lost'));

      const response = await request(httpServer).get('/posts/count').expect(500);

      expect(response.body).toEqual({
        code: 'internal.unexpected',
        message: 'Internal server error',
        details: {},
      });
    });
  });

  describe('GET /posts/:id', () => {
    it('post를 200 응답으로 반환한다', async () => {
      const now = new Date('2026-01-01T00:00:00.000Z');
      getPostUseCase.execute.mockResolvedValue({
        postId: 'post-1',
        sourceId: 'source-1',
        title: '테스트 포스트',
        subtitle: '빈 조회 줄이기',
        viewCount: 1,
        summary: { kind: 'failed' },
        series: {
          name: 'RAG',
          position: 1,
          total: 2,
          posts: [
            { postId: 'post-1', title: '테스트 포스트' },
            { postId: 'post-2', title: '다음 포스트' },
          ],
        },
        project: 'sheska',
        createdAt: now,
        updatedAt: now,
        body: '테스트 본문',
      });

      const response = await request(httpServer).get('/posts/post-1').expect(200);

      PostApi.get.response.parse(response.body);
      expect(response.body).toEqual({
        postId: 'post-1',
        sourceId: 'source-1',
        title: '테스트 포스트',
        subtitle: '빈 조회 줄이기',
        viewCount: 1,
        summary: { status: 'failed' },
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        body: '테스트 본문',
        series: {
          name: 'RAG',
          position: 1,
          total: 2,
          posts: [
            { postId: 'post-1', title: '테스트 포스트' },
            { postId: 'post-2', title: '다음 포스트' },
          ],
        },
        project: 'sheska',
      });
      expect(getPostUseCase.execute).toHaveBeenCalledWith({ postId: 'post-1' });
    });

    it('post가 없으면 404 응답을 반환한다', async () => {
      getPostUseCase.execute.mockRejectedValue(
        new NotFoundError({
          code: 'post.not_found',
          message: 'Post not found',
          details: {},
        }),
      );

      const response = await request(httpServer).get('/posts/non-existent').expect(404);

      expect(response.body).toEqual({
        code: 'post.not_found',
        message: 'Post not found',
        details: {},
      });
    });

    it('예기치 못한 오류는 500 응답으로 마스킹한다', async () => {
      getPostUseCase.execute.mockRejectedValue(new Error('DB connection lost'));

      const response = await request(httpServer).get('/posts/post-1').expect(500);

      errorResponseSchema.parse(response.body);
      expect(response.body).toEqual({
        code: 'internal.unexpected',
        message: 'Internal server error',
        details: {},
      });
    });
  });

  describe('POST /posts/:id/views', () => {
    it('방문자의 IP와 User-Agent를 넘기고 204 응답을 반환한다', async () => {
      recordPostViewUseCase.execute.mockResolvedValue(undefined);

      await request(httpServer)
        .post('/posts/post-1/views')
        .set('cf-connecting-ip', '203.0.113.1')
        .set('user-agent', 'Mozilla/5.0')
        .expect(204);

      expect(recordPostViewUseCase.execute).toHaveBeenCalledWith({
        postId: 'post-1',
        ip: '203.0.113.1',
        userAgent: 'Mozilla/5.0',
      });
    });

    it('User-Agent 헤더가 없으면 없는 그대로 넘긴다', async () => {
      recordPostViewUseCase.execute.mockResolvedValue(undefined);

      await request(httpServer).post('/posts/post-1/views').unset('user-agent').expect(204);

      expect(recordPostViewUseCase.execute).toHaveBeenCalledWith(expect.objectContaining({ userAgent: undefined }));
    });

    it('post가 없으면 404 응답을 반환한다', async () => {
      recordPostViewUseCase.execute.mockRejectedValue(
        new NotFoundError({
          code: 'post.not_found',
          message: 'Post not found',
          details: {},
        }),
      );

      const response = await request(httpServer).post('/posts/non-existent/views').expect(404);

      expect(response.body).toEqual({
        code: 'post.not_found',
        message: 'Post not found',
        details: {},
      });
    });
  });

  describe('GET /posts/:id/views', () => {
    it('조회내역 한 페이지와 다음 cursor를 200 응답으로 반환한다', async () => {
      listPostViewsUseCase.execute.mockResolvedValue({
        views: [{ viewedAt: new Date('2026-11-21T10:00:00.000Z'), ip: '203.0.113.1', client: 'unknown' }],
        nextCursor: { id: '7' },
      });

      const response = await request(httpServer).get('/posts/post-1/views').query({ limit: 1 }).expect(200);

      PostApi.listViews.response.parse(response.body);
      expect(response.body).toEqual({
        views: [{ viewedAt: '2026-11-21T10:00:00.000Z', ip: '203.0.113.1', client: 'unknown' }],
        nextCursor: encodeCursor({ id: '7' }),
      });
      expect(listPostViewsUseCase.execute).toHaveBeenCalledWith({ postId: 'post-1', cursor: null, limit: 1 });
    });

    it('받은 cursor를 풀어서 넘긴다', async () => {
      listPostViewsUseCase.execute.mockResolvedValue({ views: [], nextCursor: null });

      await request(httpServer)
        .get('/posts/post-1/views')
        .query({ cursor: encodeCursor({ id: '7' }) })
        .expect(200);

      expect(listPostViewsUseCase.execute).toHaveBeenCalledWith({ postId: 'post-1', cursor: { id: '7' }, limit: 20 });
    });

    it('잘못된 cursor는 400 응답을 반환한다', async () => {
      const response = await request(httpServer).get('/posts/post-1/views').query({ cursor: 'not-a-cursor' }).expect(400);

      expect(response.body).toMatchObject({ code: 'request.validation_failed' });
      expect(listPostViewsUseCase.execute).not.toHaveBeenCalled();
    });
  });
});
