import { type LoggerPort } from '@kernels/application';
import { type PostQuery, type PostQueryResult, type TextGenerationResult, type TextGenerator } from '@contexts/library/application/ports';
import { type PostSummary, type PostSummaryRepository } from '@contexts/library/domain';

export const EXAMPLE_POST_ID = 'example';

export const SILENT_LOGGER: LoggerPort = {
  log() {},
  error() {},
  warn() {},
  debug() {},
};

export function buildExamplePostQuery(body: string): PostQuery {
  const post: PostQueryResult = {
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

  return {
    get: () => Promise.resolve(post),
    find: () => Promise.resolve(post),
    paginate: () => {
      throw new Error('PostQuery.paginate is not used in summary experiments');
    },
    search: () => {
      throw new Error('PostQuery.search is not used in summary experiments');
    },
    count: () => Promise.resolve(1),
  };
}

export function buildCapturingSummaryRepository() {
  let saved: PostSummary | null = null;

  return {
    repository: {
      find: () => Promise.resolve(null),
      upsert: (summary) => {
        saved = summary;

        return Promise.resolve(summary);
      },
    } satisfies PostSummaryRepository,
    getSaved: () => saved,
  };
}

export function buildRecordingTextGenerator(generator: TextGenerator) {
  const results: TextGenerationResult[] = [];

  return {
    results,
    generator: {
      async generate(request, context) {
        const generated = await generator.generate(request, context);
        results.push(generated);

        return generated;
      },
    } satisfies TextGenerator,
  };
}
