import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type GetPostResponse } from '@/entities/post';
import { HttpClientProvider, HttpError, type HttpClientType as HttpClient } from '@/shared/api';
import { PostDetailPage } from './post-detail-page';

type MockHttpClientOverrides = {
  get?: ReturnType<typeof fn>;
  post?: ReturnType<typeof fn>;
  patch?: ReturnType<typeof fn>;
  postStream?: ReturnType<typeof fn>;
};

const NOW = '2026-01-05T12:00:00.000Z';
const MOCK_POST: GetPostResponse = {
  postId: 'post-1',
  sourceId: 'source-1',
  title: '테스트 포스트',
  viewCount: 7,
  summary: { status: 'pending' },
  subtitle: null,
  series: null,
  project: null,
  createdAt: NOW,
  updatedAt: NOW,
  body: [
    'Layers point downward, see [[feature-sliced-design|FSD]].',
    '',
    '## Layers',
    '',
    'A page composes widgets.',
    '',
    '## Segments',
    '',
    'A slice exposes its public API.',
  ].join('\n'),
};

function buildMockHttpClient(overrides: MockHttpClientOverrides = {}) {
  const spies = {
    get: fn(() => Promise.resolve(MOCK_POST)),
    post: fn(() => Promise.resolve(undefined)),
    patch: fn(),
    postStream: fn(),
    ...overrides,
  };
  return { ...spies, client: spies as unknown as HttpClient };
}

function withPage(client: HttpClient, { path = '/posts/post-1', route = '/posts/:id' } = {}): Decorator {
  return (Story) => (
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <HttpClientProvider client={client}>
          <Routes>
            <Route path={route} element={<Story />} />
          </Routes>
        </HttpClientProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

const meta = {
  title: 'Pages/PostDetail/PostDetailPage',
  component: PostDetailPage,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => window.localStorage.clear(),
} satisfies Meta<typeof PostDetailPage>;

export default meta;

type Story = StoryObj<typeof meta>;

type PlayContext = Parameters<NonNullable<Story['play']>>[0];

const ASK_LABEL = '이 글에 대해 질문하기';

function askRegion({ canvas }: PlayContext) {
  return canvas.getByRole('region', { name: 'Ask about this post' });
}

export const Loading: Story = {
  name: '로딩 중에는 돌아가는 링크만 그리고 빈 상태나 오류를 그리지 않는다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient({ get: fn(() => new Promise(() => {})) }).client)],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Back to posts' })).toBeDefined();
    await expect(canvas.queryByText('Not found')).toBeNull();
    await expect(canvas.queryByRole('alert')).toBeNull();
  },
};

export const TitleWithoutDates: Story = {
  name: 'post 제목을 렌더링하고 작성일과 갱신일은 보이지 않는다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: '테스트 포스트' })).toBeDefined());

    await expect(canvas.queryByText('2026.01.05')).toBeNull();
  },
};

export const SummaryPending: Story = {
  name: 'AI 요약 자리에 요약을 작성 중이라고 알린다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async ({ canvas }) => {
    const summary = await canvas.findByRole('region', { name: 'AI summary' });

    await expect(within(summary).getByText('요약 작성 중')).toBeDefined();
  },
};

const SUMMARY_LINES = ['첫 문장이다.', '둘째 문장이다.', '셋째 문장이다.', '넷째 문장이다.'];

export const SummaryReady: Story = {
  name: '요약이 있으면 요약 자리에 받은 줄을 모두 보여준다',
  tags: ['!dev'],
  decorators: [
    withPage(
      buildMockHttpClient({ get: fn(() => Promise.resolve({ ...MOCK_POST, summary: { status: 'ready', lines: SUMMARY_LINES } })) }).client,
    ),
  ],
  play: async ({ canvas }) => {
    const summary = await canvas.findByRole('region', { name: 'AI summary' });

    for (const line of SUMMARY_LINES) {
      await expect(within(summary).getByText(line)).toBeDefined();
    }
  },
};

export const SummaryFailed: Story = {
  name: '요약을 만들지 못했으면 요약 자리를 남기고 실패를 알린다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient({ get: fn(() => Promise.resolve({ ...MOCK_POST, summary: { status: 'failed' } })) }).client)],
  play: async ({ canvas }) => {
    const summary = await canvas.findByRole('region', { name: 'AI summary' });

    await expect(within(summary).getByText('요약을 만들지 못했어요')).toBeDefined();
  },
};

export const AskOpens: Story = {
  name: '질문하기를 누르면 입력 칸과 빈 대화 안내를 펼친다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async (context) => {
    const { canvas, userEvent } = context;

    await userEvent.click(await canvas.findByRole('button', { name: '질문하기' }));

    await expect(canvas.getByRole('textbox', { name: ASK_LABEL })).toBeDefined();
    await expect(within(askRegion(context)).getByText('이 글을 바탕으로 답해 드려요.')).toBeDefined();
  },
};

const sealedHttp = buildMockHttpClient();

export const AskSealed: Story = {
  name: '질문을 아직 지원하지 않으면 펼친 질문 줄을 막으로 덮고 질문을 보내지 않는다',
  tags: ['!dev'],
  decorators: [withPage(sealedHttp.client)],
  play: async (context) => {
    const { canvas, userEvent } = context;

    await userEvent.click(await canvas.findByRole('button', { name: '질문하기' }));
    await userEvent.type(canvas.getByRole('textbox', { name: ASK_LABEL }), '질문{Enter}');

    await expect(within(askRegion(context)).getByText('지원 준비 중이에요')).toBeDefined();
    await expect(canvas.getByRole('textbox', { name: ASK_LABEL })).toHaveProperty('value', '');
    await expect(sealedHttp.postStream).not.toHaveBeenCalled();
  },
};

export const AskMinimizes: Story = {
  name: '오른쪽 아래로 접으면 작은 버튼만 남고, 그 버튼을 누르면 다시 펼친다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: '오른쪽 아래로 접기' }));
    await userEvent.click(await canvas.findByRole('button', { name: '질문 열기, 질문 0개' }));

    await expect(await canvas.findByRole('textbox', { name: ASK_LABEL })).toBeDefined();
    await expect(canvas.queryByRole('button', { name: '질문하기' })).toBeNull();
  },
};

export const HeadingAnchors: Story = {
  name: '본문 heading에 outline과 같은 anchor id를 붙인다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Layers' })).toBeDefined());

    await expect(canvas.getByRole('heading', { name: 'Layers' }).id).toBe('layers');
    await expect(canvas.getByRole('heading', { name: 'Segments' }).id).toBe('segments');
  },
};

export const UnresolvedWikiLink: Story = {
  name: 'resolve되지 않은 wiki link를 label만 남겨 렌더링한다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async ({ canvas }) => {
    const link = await canvas.findByTitle('FSD — no note yet');

    await expect(link.textContent).toBe('FSD');
  },
};

function respondToSession(authenticated: boolean) {
  return fn((path: string) => Promise.resolve(path === '/auth/session' ? { authenticated } : MOCK_POST));
}

export const OwnerViewHistoryLink: Story = {
  name: '소유자에게는 조회수가 조회내역으로 가는 링크다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient({ get: respondToSession(true) }).client)],
  play: async ({ canvas }) => {
    const link = await canvas.findByRole('link', { name: '7 views, open view history' });

    await expect(link.getAttribute('href')).toBe('/posts/post-1/views');
  },
};

export const GuestViewCount: Story = {
  name: '방문자에게는 조회수를 보이지 않는다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient({ get: respondToSession(false) }).client)],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { level: 1, name: '테스트 포스트' });

    await expect(canvas.queryByText(/views/)).toBeNull();
  },
};

const recordViewHttp = buildMockHttpClient({ post: fn(() => Promise.resolve(undefined)) });

export const RecordsView: Story = {
  name: 'post를 받으면 조회를 한 번 기록한다',
  tags: ['!dev'],
  decorators: [withPage(recordViewHttp.client)],
  play: async () => {
    const { post: recordView } = recordViewHttp;

    await waitFor(() => expect(recordView).toHaveBeenCalledWith('/posts/post-1/views', {}));
    await expect(recordView).toHaveBeenCalledOnce();
  },
};

const missingPostHttp = buildMockHttpClient({
  get: fn(() => Promise.reject(new HttpError(404, 'Not Found'))),
  post: fn(() => Promise.resolve(undefined)),
});

export const SkipsViewOnFailure: Story = {
  name: 'post를 받지 못하면 조회를 기록하지 않는다',
  tags: ['!dev'],
  decorators: [withPage(missingPostHttp.client)],
  play: async ({ canvas }) => {
    const { post: recordView } = missingPostHttp;

    await waitFor(() => expect(canvas.getByRole('alert')).toBeDefined());

    await expect(recordView).not.toHaveBeenCalled();
  },
};

export const LoadError: Story = {
  name: '에러가 발생하면 상태 코드와 실패한 대상을 보여준다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient({ get: fn(() => Promise.reject(new HttpError(503, 'Service Unavailable'))) }).client)],
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('alert')).toBeDefined());

    await expect(canvas.getByText('503')).toBeDefined();
    await expect(canvas.getByText('Something went wrong while loading.')).toBeDefined();
  },
};

const pendingGetHttp = buildMockHttpClient({ get: fn(() => new Promise(() => {})) });

export const MissingId: Story = {
  name: 'post id가 없으면 빈 상태 메시지를 보여준다',
  tags: ['!dev'],
  decorators: [withPage(pendingGetHttp.client, { path: '/posts', route: '/posts' })],
  play: async ({ canvas }) => {
    const { get } = pendingGetHttp;

    await expect(canvas.getByText('Not found')).toBeDefined();
    await expect(get).not.toHaveBeenCalledWith(expect.stringMatching(/^\/posts\//), expect.anything());
  },
};

const getPostHttp = buildMockHttpClient({ get: fn(() => Promise.resolve(MOCK_POST)) });

export const GetsPostById: Story = {
  name: 'getPost를 올바른 id로 호출한다',
  tags: ['!dev'],
  decorators: [withPage(getPostHttp.client, { path: '/posts/post-42' })],
  play: async () => {
    const { get: getPost } = getPostHttp;

    await waitFor(() => expect(getPost).toHaveBeenCalledWith('/posts/post-42', expect.anything()));
  },
};

export const BackLink: Story = {
  name: 'Back to posts 링크가 /posts로 연결된다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'Back to posts' });

    await expect((link as HTMLAnchorElement).href).toContain('/posts');
  },
};

export const DocumentTitleFromPost: Story = {
  name: 'post를 받으면 document.title을 글 제목으로 갱신한다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient().client)],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { level: 1, name: '테스트 포스트' });

    await expect(document.title).toBe('테스트 포스트 | HASH');
  },
};

export const DocumentTitleNotFound: Story = {
  name: 'post가 404면 document.title을 Not Found로 갱신한다',
  tags: ['!dev'],
  decorators: [withPage(buildMockHttpClient({ get: fn(() => Promise.reject(new HttpError(404, 'Not Found'))) }).client)],
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('alert')).toBeDefined());

    await expect(document.title).toBe('Not Found | HASH');
  },
};
