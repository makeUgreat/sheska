import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { type Request } from 'express';
import { z } from 'zod';
import { type ApiRequest, type ApiResponse, PostApi, type PostSummaryResponse, PERMISSION } from '@sheska/contract';
import { callContext } from '@core/call-context';
import {
  clientAddressOf,
  cursorQueryParamSchema,
  encodeCursor,
  ErrorCodes,
  Permission,
  Public,
  ZodValidationPipe,
} from '@kernels/presentation';
import { type PostQuerySeriesWithPosts, type PostQuerySummary } from '@contexts/library/application/ports';
import { PublishPostUseCase } from '@contexts/library/application/use-cases/publish-post.use-case';
import { UnpublishPostUseCase } from '@contexts/library/application/use-cases/unpublish-post.use-case';
import { GetPostUseCase } from '@contexts/library/application/use-cases/get-post.use-case';
import { RecordPostViewUseCase } from '@contexts/library/application/use-cases/record-post-view.use-case';
import { ListPostViewsUseCase } from '@contexts/library/application/use-cases/list-post-views.use-case';
import { ListPostsUseCase } from '@contexts/library/application/use-cases/list-posts.use-case';
import { SearchPostsUseCase } from '@contexts/library/application/use-cases/search-posts.use-case';
import { CountPostsUseCase } from '@contexts/library/application/use-cases/count-posts.use-case';

const listPostsQuerySchema = PostApi.list.query.extend({
  cursor: cursorQueryParamSchema.optional(),
});

const listViewsQuerySchema = PostApi.listViews.query.extend({
  cursor: cursorQueryParamSchema.optional(),
});

const searchPostsQuerySchema = PostApi.search.query.extend({
  cursor: cursorQueryParamSchema.pipe(z.object({ id: z.string(), score: z.number('Invalid cursor') })).optional(),
});

interface PostSummary {
  readonly postId: string;
  readonly sourceId: string;
  readonly title: string;
  readonly viewCount: number;
  readonly summary: PostQuerySummary;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

@Controller()
export class PostsHttpController {
  constructor(
    private readonly publishPostUseCase: PublishPostUseCase,
    private readonly unpublishPostUseCase: UnpublishPostUseCase,
    private readonly getPostUseCase: GetPostUseCase,
    private readonly recordPostViewUseCase: RecordPostViewUseCase,
    private readonly listPostViewsUseCase: ListPostViewsUseCase,
    private readonly listPostsUseCase: ListPostsUseCase,
    private readonly searchPostsUseCase: SearchPostsUseCase,
    private readonly countPostsUseCase: CountPostsUseCase,
  ) {}

  @Get(PostApi.list.path)
  @Public()
  @ErrorCodes(PostApi.list.errors)
  async list(
    @Query(new ZodValidationPipe(listPostsQuerySchema))
    query: z.output<typeof listPostsQuerySchema>,
  ): Promise<ApiResponse<typeof PostApi.list>> {
    const result = await this.listPostsUseCase.execute({
      cursor: query.cursor ?? null,
      limit: query.limit,
      project: query.project ?? null,
    });

    return PostApi.list.response.parse({
      posts: result.posts.map((post) => ({
        ...toPostSummaryResponse(post),
        subtitle: post.subtitle,
        series: post.series,
        project: post.project,
      })),
      nextCursor: result.nextCursor ? encodeCursor(result.nextCursor) : null,
    } satisfies ApiResponse<typeof PostApi.list>);
  }

  @Post(PostApi.publish.path)
  @Permission(PERMISSION.POSTS_PUBLISH)
  @HttpCode(HttpStatus.CREATED)
  @ErrorCodes(PostApi.publish.errors)
  async publish(
    @Body(new ZodValidationPipe(PostApi.publish.request))
    body: ApiRequest<typeof PostApi.publish>,
  ): Promise<ApiResponse<typeof PostApi.publish>> {
    const result = await this.publishPostUseCase.execute({
      sourceId: body.sourceId,
    });

    return PostApi.publish.response.parse(
      toPostSummaryResponse({ ...result, summary: { kind: 'pending' } }) satisfies ApiResponse<typeof PostApi.publish>,
    );
  }

  @Delete(PostApi.unpublish.path)
  @Permission(PERMISSION.POSTS_PUBLISH)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ErrorCodes(PostApi.unpublish.errors)
  async unpublish(@Param('id') id: string): Promise<void> {
    await this.unpublishPostUseCase.execute({ postId: id });
  }

  // 정적 경로가 `:id`보다 먼저 등록되어야 한다.
  @Get(PostApi.search.path)
  @Public()
  @ErrorCodes(PostApi.search.errors)
  async search(
    @Query(new ZodValidationPipe(searchPostsQuerySchema))
    query: z.output<typeof searchPostsQuerySchema>,
  ): Promise<ApiResponse<typeof PostApi.search>> {
    const result = await this.searchPostsUseCase.execute(
      {
        query: query.q,
        cursor: query.cursor ?? null,
        limit: query.limit,
      },
      // 임베딩 검색이 실패하면 키워드 검색으로 fallback 한다.
      // 검색은 사용자 경험이 중요하므로 임베딩을 차라리 일찍 포기한다.
      callContext({ deadlineMs: 1_500, maxRetries: 1 }),
    );

    return PostApi.search.response.parse({
      posts: result.posts.map((post) => ({
        ...toPostSummaryResponse(post),
        subtitle: post.subtitle,
        matchReason: post.matchReason,
        similarity: post.similarity,
        snippet: post.snippet,
      })),
      nextCursor: result.nextCursor ? encodeCursor(result.nextCursor) : null,
      semanticSearchApplied: result.semanticSearchApplied,
    } satisfies ApiResponse<typeof PostApi.search>);
  }

  @Get(PostApi.count.path)
  @Public()
  @ErrorCodes(PostApi.count.errors)
  async count(): Promise<ApiResponse<typeof PostApi.count>> {
    const count = await this.countPostsUseCase.execute();

    return PostApi.count.response.parse({
      count,
    } satisfies ApiResponse<typeof PostApi.count>);
  }

  @Get(PostApi.get.path)
  @Public()
  @ErrorCodes(PostApi.get.errors)
  async get(@Param('id') id: string): Promise<ApiResponse<typeof PostApi.get>> {
    const result = await this.getPostUseCase.execute({ postId: id });

    return PostApi.get.response.parse({
      ...toPostSummaryResponse(result),
      subtitle: result.subtitle,
      body: result.body,
      series: result.series === null ? null : toSeriesWithPostsResponse(result.series),
      project: result.project,
    } satisfies ApiResponse<typeof PostApi.get>);
  }

  @Post(PostApi.recordView.path)
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ErrorCodes(PostApi.recordView.errors)
  async recordView(@Param('id') id: string, @Req() request: Request): Promise<void> {
    await this.recordPostViewUseCase.execute({
      postId: id,
      ip: clientAddressOf(request),
      userAgent: request.headers['user-agent'],
    });
  }

  @Get(PostApi.listViews.path)
  @Permission(PERMISSION.POST_VIEWS_READ)
  @ErrorCodes(PostApi.listViews.errors)
  async listViews(
    @Param('id') id: string,
    @Query(new ZodValidationPipe(listViewsQuerySchema))
    query: z.output<typeof listViewsQuerySchema>,
  ): Promise<ApiResponse<typeof PostApi.listViews>> {
    const result = await this.listPostViewsUseCase.execute({
      postId: id,
      cursor: query.cursor ?? null,
      limit: query.limit,
    });

    return PostApi.listViews.response.parse({
      views: result.views.map((view) => ({
        viewedAt: view.viewedAt.toISOString(),
        ip: view.ip,
        client: view.client,
      })),
      nextCursor: result.nextCursor ? encodeCursor(result.nextCursor) : null,
    } satisfies ApiResponse<typeof PostApi.listViews>);
  }
}

function toPostSummaryResponse(post: PostSummary): PostSummaryResponse {
  return {
    postId: post.postId,
    sourceId: post.sourceId,
    title: post.title,
    viewCount: post.viewCount,
    summary: toAiSummaryResponse(post.summary),
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
}

function toSeriesWithPostsResponse(series: PostQuerySeriesWithPosts): NonNullable<ApiResponse<typeof PostApi.get>['series']> {
  return {
    name: series.name,
    position: series.position,
    total: series.total,
    posts: series.posts.map((post) => ({ postId: post.postId, title: post.title })),
  };
}

function toAiSummaryResponse(summary: PostQuerySummary): PostSummaryResponse['summary'] {
  switch (summary.kind) {
    case 'pending':
      return { status: 'pending' };
    case 'completed':
      return { status: 'ready', lines: [...summary.sentences] };
    case 'failed':
      return { status: 'failed' };
  }
}
