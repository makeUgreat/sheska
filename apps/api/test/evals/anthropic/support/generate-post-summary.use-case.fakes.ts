import { type CallContext } from '@core/call-context';
import { type LoggerPort } from '@kernels/application';
import {
  type PostQuery,
  type PostQueryPaginateResult,
  type PostQueryResult,
  type PostQuerySearchResult,
  type TextGenerationRequest,
  type TextGenerationResult,
  type TextGenerator,
} from '@contexts/library/application/ports';
import { type PostSummary, type PostSummaryRepository } from '@contexts/library/domain';

export const EXAMPLE_POST_ID = 'example';

export class ExamplePostQuery implements PostQuery {
  private readonly post: PostQueryResult;

  constructor(body: string) {
    this.post = {
      postId: EXAMPLE_POST_ID,
      sourceId: EXAMPLE_POST_ID,
      title: '',
      subtitle: null,
      body,
      viewCount: 0,
      summary: { kind: 'pending' },
      series: null,
      project: null,
      createdAt: new Date(0),
      updatedAt: new Date(0),
    };
  }

  get(): Promise<PostQueryResult> {
    return Promise.resolve(this.post);
  }

  find(): Promise<PostQueryResult | null> {
    return Promise.resolve(this.post);
  }

  paginate(): Promise<PostQueryPaginateResult> {
    throw new Error('ExamplePostQuery does not paginate');
  }

  search(): Promise<PostQuerySearchResult> {
    throw new Error('ExamplePostQuery does not search');
  }

  count(): Promise<number> {
    return Promise.resolve(1);
  }
}

export class CapturingPostSummaryRepository implements PostSummaryRepository {
  saved: PostSummary | null = null;

  find(): Promise<PostSummary | null> {
    return Promise.resolve(null);
  }

  upsert(summary: PostSummary): Promise<PostSummary> {
    this.saved = summary;

    return Promise.resolve(summary);
  }
}

export class SilentLogger implements LoggerPort {
  log(): void {
    return;
  }

  error(): void {
    return;
  }

  warn(): void {
    return;
  }

  debug(): void {
    return;
  }
}

export class RecordingTextGenerator implements TextGenerator {
  readonly results: TextGenerationResult[] = [];

  constructor(private readonly generator: TextGenerator) {}

  async generate(request: TextGenerationRequest, context: CallContext): Promise<TextGenerationResult> {
    const result = await this.generator.generate(request, context);
    this.results.push(result);

    return result;
  }
}
