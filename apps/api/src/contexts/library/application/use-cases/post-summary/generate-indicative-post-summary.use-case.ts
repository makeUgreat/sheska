import { Inject, Injectable } from '@nestjs/common';
import { type CallContext } from '@core/call-context';
import { InputTooLargeError } from '@core/errors';
import { guardrails, LOGGER, type LoggerPort } from '@kernels/application';
import { type PostQuery, type TextGenerator } from '@contexts/library/application/ports';
import { PostSummary, type PostSummaryRepository, SourceFingerprint } from '@contexts/library/domain';
import {
  INDICATIVE_POST_SUMMARY_PROMPT,
  POST_QUERY,
  POST_SUMMARY_REPOSITORY,
  POST_SUMMARY_TEXT_GENERATOR,
} from '@contexts/library/library.di-tokens';
import { toIndicativePostSummaryRequest } from './generate-indicative-post-summary.prompt';
import { type PostSummaryDraft, type PostSummaryPrompt, toPostSummaryDraft } from './post-summary.prompt';
import { NonListCommaGate } from './non-list-comma.gate';

export interface GenerateIndicativePostSummaryCommand {
  readonly postId: string;
}

export type IndicativePostSummaryFailure =
  { readonly reason: 'input_too_large' } | { readonly reason: 'rejected'; readonly gate: string; readonly explanation: string };

export type GenerateIndicativePostSummaryResult =
  | { readonly kind: 'skipped'; readonly reason: 'post_missing' | 'up_to_date' | 'outdated' }
  | { readonly kind: 'completed' }
  | { readonly kind: 'failed'; readonly failure: IndicativePostSummaryFailure };

type SummarizeOutcome =
  | { readonly kind: 'completed'; readonly sentences: readonly string[]; readonly model: string }
  | { readonly kind: 'failed'; readonly failure: IndicativePostSummaryFailure };

@Injectable()
export class GenerateIndicativePostSummaryUseCase {
  constructor(
    @Inject(POST_QUERY)
    private readonly posts: PostQuery,
    @Inject(POST_SUMMARY_REPOSITORY)
    private readonly summaries: PostSummaryRepository,
    @Inject(POST_SUMMARY_TEXT_GENERATOR)
    private readonly textGenerator: TextGenerator,
    @Inject(INDICATIVE_POST_SUMMARY_PROMPT)
    private readonly prompt: PostSummaryPrompt,
    @Inject(LOGGER)
    private readonly logger: LoggerPort,
  ) {}

  async execute(command: GenerateIndicativePostSummaryCommand, context: CallContext): Promise<GenerateIndicativePostSummaryResult> {
    const { postId } = command;

    const post = await this.posts.find({ id: postId });
    if (!post) return { kind: 'skipped', reason: 'post_missing' };

    const bodyFingerprint = SourceFingerprint.ofBody(post.body);
    const existing = await this.summaries.find({ postId, kind: 'indicative' });
    if (existing?.isCompletedFor(bodyFingerprint)) return { kind: 'skipped', reason: 'up_to_date' };

    const summarized = await this.summarize(post.body, context);
    if (summarized.kind === 'failed') this.logger.warn('Indicative post summary generation failed', { postId, ...summarized.failure });
    if (await this.hasBecomeOutdatedWhileGenerating(postId, bodyFingerprint)) return { kind: 'skipped', reason: 'outdated' };

    if (summarized.kind === 'failed') {
      await this.summaries.upsert(PostSummary.fail({ postId, kind: 'indicative', fingerprint: bodyFingerprint, finishedAt: new Date() }));

      return summarized;
    }

    const { sentences, model } = summarized;
    await this.summaries.upsert(
      PostSummary.complete({ postId, kind: 'indicative', fingerprint: bodyFingerprint, sentences, model, finishedAt: new Date() }),
    );

    return { kind: 'completed' };
  }

  async handleFailure(command: GenerateIndicativePostSummaryCommand): Promise<void> {
    const { postId } = command;

    const post = await this.posts.find({ id: postId });
    if (!post) return;

    const bodyFingerprint = SourceFingerprint.ofBody(post.body);
    const existing = await this.summaries.find({ postId, kind: 'indicative' });
    if (existing?.isCompletedFor(bodyFingerprint)) return;

    await this.summaries.upsert(PostSummary.fail({ postId, kind: 'indicative', fingerprint: bodyFingerprint, finishedAt: new Date() }));
  }

  private async summarize(body: string, context: CallContext): Promise<SummarizeOutcome> {
    try {
      const outcome = await guardrails<PostSummaryDraft>({ maxRegenerations: 0 })
        .check(new NonListCommaGate(), 'fix')
        .execute(async () => {
          const result = await this.textGenerator.generate(toIndicativePostSummaryRequest(body, this.prompt), context);

          return toPostSummaryDraft(result);
        });
      if (outcome.kind === 'rejected') return { kind: 'failed', failure: { reason: 'rejected', ...outcome.failure } };

      const { sentences, model } = outcome.output;
      return { kind: 'completed', sentences, model };
    } catch (error: unknown) {
      if (error instanceof InputTooLargeError) return { kind: 'failed', failure: { reason: 'input_too_large' } };

      throw error;
    }
  }

  private async hasBecomeOutdatedWhileGenerating(postId: string, fingerprint: SourceFingerprint): Promise<boolean> {
    const latest = await this.posts.find({ id: postId });
    if (!latest) return true;

    return !SourceFingerprint.ofBody(latest.body).equals(fingerprint);
  }
}
