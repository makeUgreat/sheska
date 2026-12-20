import { trace } from '@opentelemetry/api';
import { tracing } from '@opentelemetry/sdk-node';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeDeadline } from '@core/deadline';
import { type CallContext } from '@core/call-context';
import { BadResponseError, InputTooLargeError, InvalidDataError, TimeoutError, UnavailableError } from '@core/errors';
import { type TextGenerationRequest } from '@contexts/library/application/ports';
import { TextGeminiGenerator, type TextGeminiGeneratorOptions } from '../text.gemini.generator';

const REQUEST: TextGenerationRequest = {
  instructions: '<role>요약 도구</role>',
  input: [{ role: 'user', content: '<post>본문</post>' }],
  maxOutputTokens: 2_048,
};

describe('TextGeminiGenerator', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('지침은 systemInstruction, 입력은 contents로 보내고 thinkingLevel을 전달한다', async () => {
    const fetchMock = stubFetch(() => generateContentResponse());

    await createGenerator({ model: 'gemini-4-hydrogen', thinkingLevel: 'medium' }).generate(REQUEST, buildContext());

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1/models/gemini-4-hydrogen:generateContent');
    expect(new Headers(init.headers).get('x-goog-api-key')).toBe('test-key');
    expect(JSON.parse(init.body as string)).toEqual({
      contents: [{ role: 'user', parts: [{ text: '<post>본문</post>' }] }],
      systemInstruction: { role: 'user', parts: [{ text: '<role>요약 도구</role>' }] },
      generationConfig: {
        maxOutputTokens: 2_048,
        thinkingConfig: { thinkingLevel: 'MEDIUM' },
      },
    });
  });

  it('입력 대화를 순서와 역할을 지켜 contents로 보내며 assistant는 model로 바꾼다', async () => {
    const fetchMock = stubFetch(() => generateContentResponse());
    const request: TextGenerationRequest = {
      ...REQUEST,
      input: [
        { role: 'user', content: '<post>본문</post>' },
        { role: 'assistant', content: '<sentence>첫 응답</sentence>' },
        { role: 'user', content: '다시 써라' },
      ],
    };

    await createGenerator().generate(request, buildContext());

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body as string)).toMatchObject({
      contents: [
        { role: 'user', parts: [{ text: '<post>본문</post>' }] },
        { role: 'model', parts: [{ text: '<sentence>첫 응답</sentence>' }] },
        { role: 'user', parts: [{ text: '다시 써라' }] },
      ],
    });
  });

  it('연속된 같은 role 메시지는 하나의 Content의 parts로 합쳐 보낸다', async () => {
    const fetchMock = stubFetch(() => generateContentResponse());
    const request: TextGenerationRequest = {
      ...REQUEST,
      input: [
        { role: 'user', content: '<post>본문</post>' },
        { role: 'user', content: '<violation>비어 있음</violation>\n다시 써라.' },
      ],
    };

    await createGenerator().generate(request, buildContext());

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body as string)).toMatchObject({
      contents: [
        {
          role: 'user',
          parts: [{ text: '<post>본문</post>' }, { text: '<violation>비어 있음</violation>\n다시 써라.' }],
        },
      ],
    });
  });

  it.each<{ name: string; input: TextGenerationRequest['input'] }>([
    { name: '빈 대화', input: [] },
    {
      name: 'assistant로 시작하는 대화',
      input: [
        { role: 'assistant', content: '<sentence>첫 응답</sentence>' },
        { role: 'user', content: '다시 써라' },
      ],
    },
  ])('$name은 호출하지 않고 첫 메시지가 user가 아니라는 InvalidDataError를 던진다', async ({ input }) => {
    const fetchMock = stubFetch(() => generateContentResponse());

    const result = createGenerator().generate({ ...REQUEST, input }, buildContext());

    await expect(result).rejects.toMatchObject({ kind: 'invalid_data', code: 'gemini.first_message_not_user' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('assistant로 끝나는 대화는 prefill이므로 호출하지 않고 InvalidDataError를 던진다', async () => {
    const fetchMock = stubFetch(() => generateContentResponse());
    const input: TextGenerationRequest['input'] = [
      { role: 'user', content: '<post>본문</post>' },
      { role: 'assistant', content: '<sentence>' },
    ];

    const result = createGenerator().generate({ ...REQUEST, input }, buildContext());

    await expect(result).rejects.toMatchObject({ kind: 'invalid_data', code: 'gemini.prefill_unsupported' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('thought part는 버리고 일반 text part만 이어 붙여 응답 모델과 함께 돌려준다', async () => {
    stubFetch(() =>
      generateContentResponse({
        modelVersion: 'gemini-4-hydrogen-001',
        candidates: [
          {
            finishReason: 'STOP',
            content: {
              role: 'model',
              parts: [
                { text: '내부 추론 내용', thought: true },
                { text: '<sentence>첫 문장임</sentence>' },
                { text: '<sentence>둘째 문장임</sentence>' },
              ],
            },
          },
        ],
      }),
    );

    const result = await createGenerator().generate(REQUEST, buildContext());

    expect(result).toEqual({
      text: '<sentence>첫 문장임</sentence><sentence>둘째 문장임</sentence>',
      model: 'gemini-4-hydrogen-001',
      finishReason: 'completed',
    });
  });

  it('응답에 modelVersion이 없으면 요청한 모델 이름을 돌려준다', async () => {
    stubFetch(() => generateContentResponse({ modelVersion: undefined }));

    const result = await createGenerator().generate(REQUEST, buildContext());

    expect(result.model).toBe('gemini-4-hydrogen');
  });

  it.each([
    { raw: 'STOP', finishReason: 'completed' },
    { raw: 'MAX_TOKENS', finishReason: 'truncated' },
    { raw: 'CONTINUATION', finishReason: 'truncated' },
    { raw: 'SAFETY', finishReason: 'refused' },
    { raw: 'RECITATION', finishReason: 'refused' },
    { raw: 'BLOCKLIST', finishReason: 'refused' },
    { raw: 'PROHIBITED_CONTENT', finishReason: 'refused' },
    { raw: 'SPII', finishReason: 'refused' },
  ])('finishReason $raw을 $finishReason으로 바꾼다', async ({ raw, finishReason }) => {
    stubFetch(() =>
      generateContentResponse({
        candidates: [{ finishReason: raw, content: { role: 'model', parts: [{ text: '<sentence>요약</sentence>' }] } }],
      }),
    );

    const result = await createGenerator().generate(REQUEST, buildContext());

    expect(result.finishReason).toBe(finishReason);
  });

  it('promptFeedback의 blockReason이 있으면 후보가 없어도 refused로 돌려준다', async () => {
    stubFetch(() =>
      generateContentResponse({
        candidates: [],
        promptFeedback: { blockReason: 'SAFETY' },
      }),
    );

    const result = await createGenerator().generate(REQUEST, buildContext());

    expect(result).toEqual({
      text: '',
      model: 'gemini-4-hydrogen',
      finishReason: 'refused',
    });
  });

  it('차단 사유 없이 후보가 비어 있으면 InvalidDataError를 던진다', async () => {
    stubFetch(() => generateContentResponse({ candidates: [] }));

    await expect(createGenerator().generate(REQUEST, buildContext())).rejects.toMatchObject({
      kind: 'invalid_data',
      code: 'gemini.empty_response',
    });
  });

  it.each(['OTHER', 'LANGUAGE', 'IMAGE_SAFETY', 'MALFORMED_FUNCTION_CALL', 'UNEXPECTED_TOOL_CALL', undefined])(
    '예상하지 않은 finishReason %j이면 InvalidDataError를 던진다',
    async (raw) => {
      stubFetch(() =>
        generateContentResponse({
          candidates: [{ finishReason: raw, content: { role: 'model', parts: [{ text: '' }] } }],
        }),
      );

      await expect(createGenerator().generate(REQUEST, buildContext())).rejects.toThrow(InvalidDataError);
    },
  );

  it.each([
    { name: '413', status: 413, message: 'Request entity too large' },
    {
      name: '토큰 상한을 넘긴 400',
      status: 400,
      message: 'The input token count (1200000) exceeds the maximum number of tokens allowed (1048576).',
    },
  ])('$name 응답은 InputTooLargeError로 바꾼다', async ({ status, message }) => {
    stubFetch(() => errorResponse(status, message));

    await expect(createGenerator().generate(REQUEST, buildContext())).rejects.toThrow(InputTooLargeError);
  });

  it('다른 이유의 400 응답은 다시 시도하지 않는 BadResponseError로 바꾼다', async () => {
    const fetchMock = stubFetch(() => errorResponse(400, 'maxOutputTokens must be positive'));

    await expect(createGenerator().generate(REQUEST, buildContext(60_000, 2))).rejects.toMatchObject({
      kind: 'bad_response',
      details: { statusCode: 400 },
    });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('429 응답은 BadResponseError로 바꾼다', async () => {
    stubFetch(() => errorResponse(429, 'rate limited'));

    await expect(createGenerator().generate(REQUEST, buildContext())).rejects.toMatchObject({
      kind: 'bad_response',
      details: { statusCode: 429 },
    });
  });

  it('503 응답 뒤 재시도 예산만큼 한 번 더 시도한다', async () => {
    const fetchMock = stubFetch((call) => (call === 1 ? errorResponse(503, 'overloaded') : generateContentResponse()));

    const result = await createGenerator().generate(REQUEST, buildContext(60_000, 1));

    expect(result.finishReason).toBe('completed');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('SDK 자체 재시도를 꺼 두므로 재시도 예산이 0이면 503 응답을 한 번만 호출하고 BadResponseError로 던진다', async () => {
    const fetchMock = stubFetch(() => errorResponse(503, 'overloaded'));

    await expect(createGenerator().generate(REQUEST, buildContext(60_000, 0))).rejects.toThrow(BadResponseError);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('연결하지 못하면 UnavailableError를 던진다', async () => {
    stubFetch(() => Promise.reject(new TypeError('fetch failed')));

    await expect(createGenerator().generate(REQUEST, buildContext())).rejects.toThrow(UnavailableError);
  });

  it('네트워크 오류가 아닌 TypeError는 UnavailableError로 감싸지 않고 그대로 전파한다', async () => {
    stubFetch(() => Promise.reject(new TypeError('invalid argument')));

    await expect(createGenerator().generate(REQUEST, buildContext(60_000, 1))).rejects.toThrow(TypeError);
  });

  it('응답 본문이 깨진 JSON이면 InvalidDataError를 던진다', async () => {
    stubFetch(() => new Response('<html>bad gateway</html>', { status: 200, headers: { 'content-type': 'application/json' } }));

    await expect(createGenerator().generate(REQUEST, buildContext())).rejects.toMatchObject({
      kind: 'invalid_data',
      code: 'gemini.invalid_response',
    });
  });

  it('deadline 안에 응답이 없으면 TimeoutError를 던진다', async () => {
    stubFetch(
      (_call, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    await expect(createGenerator().generate(REQUEST, buildContext(50, 0))).rejects.toThrow(TimeoutError);
  });

  it('지침, 입력, 응답 내용을 호출 span에 남긴다', async () => {
    const exporter = new tracing.InMemorySpanExporter();
    const provider = new tracing.BasicTracerProvider({ spanProcessors: [new tracing.SimpleSpanProcessor(exporter)] });
    trace.setGlobalTracerProvider(provider);
    stubFetch(() => generateContentResponse());

    try {
      await createGenerator().generate(REQUEST, buildContext());
      await provider.forceFlush();
    } finally {
      trace.disable();
    }

    const [span] = exporter.getFinishedSpans();
    expect(span.attributes).toMatchObject({
      'gen_ai.operation.name': 'generate_content',
      'gen_ai.provider.name': 'gcp.gemini',
      'gen_ai.request.model': 'gemini-4-hydrogen',
      'gen_ai.response.model': 'gemini-4-hydrogen',
      'gen_ai.system_instructions': JSON.stringify([{ type: 'text', content: '<role>요약 도구</role>' }]),
      'gen_ai.input.messages': JSON.stringify([{ role: 'user', parts: [{ type: 'text', content: '<post>본문</post>' }] }]),
      'gen_ai.usage.input_tokens': 10,
      'gen_ai.usage.output_tokens': 5,
    });
    expect(span.attributes['gen_ai.output.messages']).toContain('<sentence>요약 문장임</sentence>');
  });
});

function createGenerator(
  options: TextGeminiGeneratorOptions = { model: 'gemini-4-hydrogen', thinkingLevel: 'medium' },
): TextGeminiGenerator {
  return new TextGeminiGenerator({ apiKey: 'test-key' }, options);
}

function buildContext(remainingMs = 60_000, maxRetries = 0): CallContext {
  return { deadline: computeDeadline(remainingMs), maxRetries };
}

function stubFetch(respond: (call: number, init: RequestInit) => Response | Promise<Response>) {
  let call = 0;
  const fetchMock = vi.fn((_url: string, init: RequestInit) => {
    call += 1;
    return Promise.resolve(respond(call, init));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function generateContentResponse(overrides: Record<string, unknown> = {}): Response {
  return Response.json({
    modelVersion: 'gemini-4-hydrogen',
    candidates: [
      {
        finishReason: 'STOP',
        content: {
          role: 'model',
          parts: [{ text: '<sentence>요약 문장임</sentence>' }],
        },
      },
    ],
    usageMetadata: {
      promptTokenCount: 10,
      candidatesTokenCount: 5,
    },
    ...overrides,
  });
}

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: { code: status, message, status: status === 400 ? 'INVALID_ARGUMENT' : 'UNAVAILABLE' } }, { status });
}
