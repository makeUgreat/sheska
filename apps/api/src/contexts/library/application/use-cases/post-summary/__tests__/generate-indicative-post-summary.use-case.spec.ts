import { describe, expect, it, vi } from 'vitest';
import { callContext } from '@core/call-context';
import { InputTooLargeError, UnavailableError } from '@core/errors';
import { type PostQueryResult, type TextGenerationResult } from '@contexts/library/application/ports';
import { PostSummary, SourceFingerprint } from '@contexts/library/domain';
import { GenerateIndicativePostSummaryUseCase } from '../generate-indicative-post-summary.use-case';

const BODY = ['# Outbox', '이벤트를 트랜잭션과 함께 저장한다. 별도 relay가 저장한 이벤트를 읽어 메시지 브로커로 보낸다.'].join('\n');
const CONTEXT = callContext({ deadlineMs: 60_000, maxRetries: 0 });
const PROMPT = { instructions: '<role>안내 도구</role>', maxOutputTokens: 1_024 };
const SUMMARY = 'Outbox 패턴으로 이벤트를 잃지 않고 보내는 방법을 다룬다.';

describe('GenerateIndicativePostSummaryUseCase', () => {
  it('본문으로 만든 문장을 완료한 안내형 요약으로 저장한다', async () => {
    const { useCase, generator, summaries } = setup();

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'completed' });
    expect(generator.generate).toHaveBeenCalledWith(
      { instructions: PROMPT.instructions, input: [{ role: 'user', content: BODY }], maxOutputTokens: PROMPT.maxOutputTokens },
      CONTEXT,
    );
    expect(savedSummary(summaries).getProps()).toMatchObject({
      kind: 'indicative',
      fingerprint: SourceFingerprint.ofBody(BODY),
      outcome: { kind: 'completed', sentences: [SUMMARY], model: 'claude-haiku-5-5' },
    });
  });

  it('안내형 요약을 찾아 같은 본문으로 완료했는지 본다', async () => {
    const { useCase, summaries } = setup();

    await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(summaries.find).toHaveBeenCalledWith({ postId: 'post-1', kind: 'indicative' });
  });

  it('post가 없으면 생성하지 않고 건너뛴다', async () => {
    const { useCase, generator, summaries } = setup({ posts: [null] });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'skipped', reason: 'post_missing' });
    expect(generator.generate).not.toHaveBeenCalled();
    expect(summaries.upsert).not.toHaveBeenCalled();
  });

  it('같은 본문의 완료한 안내형 요약이 있으면 생성하지 않고 건너뛴다', async () => {
    const existing = PostSummary.complete({
      postId: 'post-1',
      kind: 'indicative',
      fingerprint: SourceFingerprint.ofBody(BODY),
      sentences: ['이미 만든 요약임'],
      model: 'claude-haiku-5-5',
      finishedAt: new Date(),
    });
    const { useCase, generator, summaries } = setup({ existing });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'skipped', reason: 'up_to_date' });
    expect(generator.generate).not.toHaveBeenCalled();
    expect(summaries.upsert).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: '응답이 잘리면',
      result: { text: '잘린', model: 'claude-haiku-5-5', finishReason: 'truncated' } as const,
      explanation: 'truncated',
    },
    { name: '모델이 거부하면', result: { text: '', model: 'claude-haiku-5-5', finishReason: 'refused' } as const, explanation: 'refused' },
  ])('$name 다시 만들지 않고 실패한 안내형 요약으로 저장하며 걸린 게이트를 남긴다', async ({ result: generated, explanation }) => {
    const { useCase, generator, summaries, logger } = setup({ result: generated });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'failed', failure: { reason: 'rejected', gate: 'completed', explanation } });
    expect(savedSummary(summaries).getProps()).toMatchObject({ kind: 'indicative', outcome: { kind: 'failed' } });
    expect(logger.warn).toHaveBeenCalledWith('Indicative post summary generation failed', {
      postId: 'post-1',
      reason: 'rejected',
      gate: 'completed',
      explanation,
    });
    expect(generator.generate).toHaveBeenCalledOnce();
  });

  // nocap: library-summary-8
  it('나열이 아닌 쉼표를 지운 문장을 저장한다', async () => {
    const { useCase, summaries } = setup({
      result: { text: '캐시를 도입하고, 트래픽, 지연, 에러를 줄인 과정을 다룬다.', model: 'claude-haiku-5-5', finishReason: 'completed' },
    });

    await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(savedSummary(summaries).getProps().outcome).toMatchObject({
      kind: 'completed',
      sentences: ['캐시를 도입하고 트래픽, 지연, 에러를 줄인 과정을 다룬다.'],
    });
  });

  it('입력이 모델 한도를 넘으면 실패한 안내형 요약으로 저장한다', async () => {
    const { useCase, summaries } = setup({
      error: new InputTooLargeError({ code: 'text_generator.input_too_large', message: 'Input is too large', details: {} }),
    });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'failed', failure: { reason: 'input_too_large' } });
    expect(savedSummary(summaries).getProps()).toMatchObject({ kind: 'indicative', outcome: { kind: 'failed' } });
  });

  it('생성기가 일시적으로 실패하면 저장하지 않고 에러를 그대로 던진다', async () => {
    const error = new UnavailableError({ code: 'text_generator.unavailable', message: 'Provider is unavailable', details: {} });
    const { useCase, summaries } = setup({ error });

    await expect(useCase.execute({ postId: 'post-1' }, CONTEXT)).rejects.toBe(error);
    expect(summaries.upsert).not.toHaveBeenCalled();
  });

  it.each([
    { name: '본문이 바뀌면', latest: postResult('# Outbox\n바뀐 본문') },
    { name: 'post가 지워지면', latest: null },
  ])('생성하는 동안 $name 저장하지 않고 건너뛴다', async ({ latest }) => {
    const { useCase, summaries } = setup({ posts: [postResult(BODY), latest] });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'skipped', reason: 'outdated' });
    expect(summaries.upsert).not.toHaveBeenCalled();
  });
});

describe('GenerateIndicativePostSummaryUseCase.handleFailure', () => {
  it('재시도를 모두 쓴 요약은 지금 본문의 실패한 안내형 요약으로 저장한다', async () => {
    const { useCase, summaries } = setup();

    await useCase.handleFailure({ postId: 'post-1' });

    expect(savedSummary(summaries).getProps()).toMatchObject({
      kind: 'indicative',
      fingerprint: SourceFingerprint.ofBody(BODY),
      outcome: { kind: 'failed' },
    });
  });

  it('post가 없으면 저장하지 않는다', async () => {
    const { useCase, summaries } = setup({ posts: [null] });

    await useCase.handleFailure({ postId: 'post-1' });

    expect(summaries.upsert).not.toHaveBeenCalled();
  });

  it('같은 본문의 완료한 안내형 요약이 있으면 덮어쓰지 않는다', async () => {
    const existing = PostSummary.complete({
      postId: 'post-1',
      kind: 'indicative',
      fingerprint: SourceFingerprint.ofBody(BODY),
      sentences: ['이미 만든 요약임'],
      model: 'claude-haiku-5-5',
      finishedAt: new Date(),
    });
    const { useCase, summaries } = setup({ existing });

    await useCase.handleFailure({ postId: 'post-1' });

    expect(summaries.upsert).not.toHaveBeenCalled();
  });
});

function setup(
  options: {
    posts?: (PostQueryResult | null)[];
    existing?: PostSummary | null;
    result?: TextGenerationResult;
    error?: Error;
  } = {},
) {
  const posts = { find: vi.fn() };
  for (const post of options.posts ?? [postResult(BODY), postResult(BODY)]) posts.find.mockResolvedValueOnce(post);
  const summaries = {
    find: vi.fn().mockResolvedValue(options.existing ?? null),
    upsert: vi.fn().mockImplementation((summary: PostSummary) => Promise.resolve(summary)),
  };
  const generator = {
    generate: options.error
      ? vi.fn().mockRejectedValue(options.error)
      : vi.fn().mockResolvedValue(options.result ?? { text: SUMMARY, model: 'claude-haiku-5-5', finishReason: 'completed' }),
  };
  const logger = { log: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() };
  const useCase = new GenerateIndicativePostSummaryUseCase(posts as never, summaries, generator, PROMPT, logger);

  return { useCase, generator, summaries, logger };
}

function postResult(body: string): PostQueryResult {
  return {
    postId: 'post-1',
    sourceId: 'source-1',
    title: 'Outbox',
    subtitle: null,
    body,
    viewCount: 0,
    summary: { kind: 'pending' },
    series: null,
    project: null,
    createdAt: new Date('2026-11-21T00:00:00Z'),
    updatedAt: new Date('2026-11-21T00:00:00Z'),
  };
}

function savedSummary(summaries: { upsert: ReturnType<typeof vi.fn> }): PostSummary {
  return summaries.upsert.mock.calls[0]?.[0] as PostSummary;
}
