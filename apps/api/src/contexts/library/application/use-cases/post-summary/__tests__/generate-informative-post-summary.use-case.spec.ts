import { describe, expect, it, vi } from 'vitest';
import { callContext } from '@core/call-context';
import { InputTooLargeError, UnavailableError } from '@core/errors';
import { type PostQueryResult, type TextGenerationResult } from '@contexts/library/application/ports';
import { PostSummary, SourceFingerprint } from '@contexts/library/domain';
import { GenerateInformativePostSummaryUseCase } from '../generate-informative-post-summary.use-case';

const BODY = [
  '# Outbox',
  '이벤트를 트랜잭션과 함께 저장한다. 별도 relay가 저장한 이벤트를 읽어 메시지 브로커로 보낸다.',
  '전송에 실패하면 다음 주기에 다시 보내므로 이벤트가 사라지지 않는다.',
].join('\n');
const CONTEXT = callContext({ deadlineMs: 60_000, maxRetries: 0 });
const PROMPT = { instructions: '<role>요약 도구</role>', maxOutputTokens: 1_024 };
const SUMMARY = '이벤트를 트랜잭션과 함께 저장한다. relay가 이벤트를 브로커로 보낸다. 실패하면 다음 주기에 다시 보낸다.';
const SUMMARY_SENTENCES = ['이벤트를 트랜잭션과 함께 저장한다.', 'relay가 이벤트를 브로커로 보낸다.', '실패하면 다음 주기에 다시 보낸다.'];

describe('GenerateInformativePostSummaryUseCase', () => {
  it('본문을 요약해 완료한 요약으로 저장한다', async () => {
    const { useCase, generator, summaries } = setup({
      result: completedResult(SUMMARY),
    });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'completed' });
    expect(generator.generate).toHaveBeenCalledWith(expect.objectContaining({ input: [{ role: 'user', content: BODY }] }), CONTEXT);
    expect(savedSummary(summaries).getProps()).toMatchObject({
      fingerprint: SourceFingerprint.ofBody(BODY),
      outcome: { kind: 'completed', sentences: SUMMARY_SENTENCES, model: 'claude-haiku-5-5' },
    });
  });

  it('주입받은 프롬프트의 지침과 출력 토큰 상한으로 요청한다', async () => {
    const { useCase, generator } = setup();

    await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(generator.generate).toHaveBeenCalledWith(
      expect.objectContaining({ instructions: PROMPT.instructions, maxOutputTokens: PROMPT.maxOutputTokens }),
      CONTEXT,
    );
  });

  it('post가 없으면 생성하지 않고 건너뛴다', async () => {
    const { useCase, generator, summaries } = setup({ posts: [null] });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'skipped', reason: 'post_missing' });
    expect(generator.generate).not.toHaveBeenCalled();
    expect(summaries.upsert).not.toHaveBeenCalled();
  });

  // nocap: library-summary-3
  it('같은 본문의 완료한 요약이 있으면 생성하지 않고 건너뛴다', async () => {
    const existing = PostSummary.complete({
      postId: 'post-1',
      kind: 'informative',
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

  // nocap: library-summary-3
  it('같은 본문의 실패한 요약이 있으면 다시 생성한다', async () => {
    const existing = PostSummary.fail({
      postId: 'post-1',
      kind: 'informative',
      fingerprint: SourceFingerprint.ofBody(BODY),
      finishedAt: new Date(),
    });
    const { useCase, summaries } = setup({ existing, result: completedResult(SUMMARY) });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'completed' });
    expect(savedSummary(summaries).getProps().outcome).toMatchObject({ kind: 'completed', sentences: SUMMARY_SENTENCES });
  });

  // nocap: library-summary-5
  it.each([
    {
      name: '응답이 잘리면',
      result: { text: '잘린', model: 'claude-haiku-5-5', finishReason: 'truncated' } as const,
      explanation: 'truncated',
    },
    {
      name: '모델이 거부하면',
      result: { text: '', model: 'claude-haiku-5-5', finishReason: 'refused' } as const,
      explanation: 'refused',
    },
  ])('$name 다시 생성하지 않고 실패한 요약으로 저장하며 걸린 게이트를 남긴다', async ({ result: generated, explanation }) => {
    const { useCase, generator, summaries, logger } = setup({ result: generated });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'failed', failure: { reason: 'rejected', gate: 'completed', explanation } });
    expect(savedSummary(summaries).getProps().outcome).toEqual({ kind: 'failed' });
    expect(logger.warn).toHaveBeenCalledWith('Post summary generation failed', {
      postId: 'post-1',
      reason: 'rejected',
      gate: 'completed',
      explanation,
    });
    expect(generator.generate).toHaveBeenCalledOnce();
  });

  // nocap: library-summary-7
  it('요약이 3~4문장이 아니면 어긴 규칙을 알려 주고 다시 만든다', async () => {
    const { useCase, generator, summaries } = setup({ result: completedResult(SUMMARY) });
    generator.generate.mockResolvedValueOnce(completedResult('한 문장이다. 두 문장이다.'));

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'completed' });
    expect(generator.generate).toHaveBeenCalledTimes(2);
    expect(generator.generate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        input: expect.arrayContaining([
          { role: 'user', content: expect.stringContaining('<violation>2문장 (3~4문장이어야 함)</violation>') as string },
        ]) as unknown,
      }),
      CONTEXT,
    );
    expect(savedSummary(summaries).getProps().outcome).toMatchObject({ kind: 'completed', sentences: SUMMARY_SENTENCES });
  });

  // nocap: library-summary-7
  it('3번 다시 만들어도 3~4문장이 아니면 실패한 요약으로 저장한다', async () => {
    const { useCase, generator, summaries, logger } = setup({ result: completedResult('한 문장이다. 두 문장이다.') });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({
      kind: 'failed',
      failure: { reason: 'rejected', gate: 'sentence-count', explanation: '2문장 (3~4문장이어야 함)' },
    });
    expect(generator.generate).toHaveBeenCalledTimes(4);
    expect(savedSummary(summaries).getProps().outcome).toEqual({ kind: 'failed' });
    expect(logger.warn).toHaveBeenCalledWith('Post summary generation failed', {
      postId: 'post-1',
      reason: 'rejected',
      gate: 'sentence-count',
      explanation: '2문장 (3~4문장이어야 함)',
    });
  });

  // nocap: library-summary-8
  it('나열이 아닌 쉼표를 지운 문장을 저장한다', async () => {
    const { useCase, summaries } = setup({
      result: completedResult('캐시를 도입하고, 부하를 줄였다. 트래픽, 지연, 에러를 본다. 현재 규모에서는 충분하다.'),
    });

    await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(savedSummary(summaries).getProps().outcome).toMatchObject({
      kind: 'completed',
      sentences: ['캐시를 도입하고 부하를 줄였다.', '트래픽, 지연, 에러를 본다.', '현재 규모에서는 충분하다.'],
    });
  });

  // nocap: library-summary-5
  it('입력이 모델 한도를 넘으면 실패한 요약으로 저장한다', async () => {
    const { useCase, summaries, logger } = setup({
      error: new InputTooLargeError({ code: 'text_generator.input_too_large', message: 'Input is too large', details: {} }),
    });

    const result = await useCase.execute({ postId: 'post-1' }, CONTEXT);

    expect(result).toEqual({ kind: 'failed', failure: { reason: 'input_too_large' } });
    expect(savedSummary(summaries).getProps().outcome).toEqual({ kind: 'failed' });
    expect(logger.warn).toHaveBeenCalledWith('Post summary generation failed', { postId: 'post-1', reason: 'input_too_large' });
  });

  it('생성기가 일시적으로 실패하면 저장하지 않고 에러를 그대로 던진다', async () => {
    const error = new UnavailableError({ code: 'text_generator.unavailable', message: 'Provider is unavailable', details: {} });
    const { useCase, summaries } = setup({ error });

    await expect(useCase.execute({ postId: 'post-1' }, CONTEXT)).rejects.toBe(error);
    expect(summaries.upsert).not.toHaveBeenCalled();
  });

  // nocap: library-summary-4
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

describe('GenerateInformativePostSummaryUseCase.handleFailure', () => {
  // nocap: library-summary-6
  it('재시도를 모두 쓴 요약은 지금 본문의 실패한 요약으로 저장한다', async () => {
    const { useCase, summaries, logger, generator } = setup();

    await useCase.handleFailure({ postId: 'post-1' });

    expect(savedSummary(summaries).getProps()).toMatchObject({
      fingerprint: SourceFingerprint.ofBody(BODY),
      outcome: { kind: 'failed' },
    });
    expect(logger.warn).not.toHaveBeenCalled();
    expect(generator.generate).not.toHaveBeenCalled();
  });

  it('post가 없으면 저장하지 않는다', async () => {
    const { useCase, summaries } = setup({ posts: [null] });

    await useCase.handleFailure({ postId: 'post-1' });

    expect(summaries.upsert).not.toHaveBeenCalled();
  });

  it('같은 본문의 완료한 요약이 있으면 덮어쓰지 않는다', async () => {
    const existing = PostSummary.complete({
      postId: 'post-1',
      kind: 'informative',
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
    prompt?: typeof PROMPT;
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
      : vi.fn().mockResolvedValue(options.result ?? completedResult(SUMMARY)),
  };
  const logger = { log: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() };
  const useCase = new GenerateInformativePostSummaryUseCase(posts as never, summaries, generator, options.prompt ?? PROMPT, logger);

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

function completedResult(text: string): TextGenerationResult {
  return { text, model: 'claude-haiku-5-5', finishReason: 'completed' };
}

function savedSummary(summaries: { upsert: ReturnType<typeof vi.fn> }): PostSummary {
  return summaries.upsert.mock.calls[0]?.[0] as PostSummary;
}
