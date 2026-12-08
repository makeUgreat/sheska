import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type Memo } from '@/entities/memo';
import { HttpClientProvider, HttpError, type HttpClientType as HttpClient } from '@/shared/api';
import { MemoListSection } from './memo-list-section';

function at(day: number, hours: number, minutes: number) {
  return new Date(2026, 11, day, hours, minutes).toISOString();
}

const memos: Memo[] = [
  { memoId: 'memo-5', body: 'PR 3 시안 보고 행 모양 정하기', createdAt: at(9, 14, 20) },
  {
    memoId: 'memo-4',
    body: 'Phoenix trace에서 요약 재생성 횟수 확인할 것\n- summary.regenerate span\n- 11-28 이후만',
    createdAt: at(9, 11, 5),
  },
  { memoId: 'memo-3', body: 'About 화면 리드 문단 문구 다시 읽어 보기', createdAt: at(9, 9, 41) },
  {
    memoId: 'memo-2',
    body: '각주 미리보기 카드가 좁은 화면에서 본문 밖으로 나가는지 확인. 320px에서 카드 오른쪽 끝이 잘리면 left를 min()으로 계산하도록 바꾸기.',
    createdAt: at(8, 23, 12),
  },
  {
    memoId: 'memo-1',
    body: 'https://example.com/a/very/long/url/that/does/not/break/at/any/space/in/the/memo/body',
    createdAt: at(8, 18, 30),
  },
];

const meta = {
  title: 'Widgets/MemoList/MemoListSection',
  component: MemoListSection,
  decorators: [
    (Story) => (
      <HttpClientProvider client={{ delete: () => Promise.resolve(undefined) } as unknown as HttpClient}>
        <QueryClientProvider client={new QueryClient()}>
          <div className="w-[700px] max-w-full">
            <Story />
          </div>
        </QueryClientProvider>
      </HttpClientProvider>
    ),
  ],
} satisfies Meta<typeof MemoListSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Success: Story = {
  args: { state: { status: 'success', memos, hasNextPage: false, sentinelRef: null } },
};

export const MorePages: Story = {
  args: { state: { status: 'success', memos, hasNextPage: true, sentinelRef: null } },
};

export const Empty: Story = {
  args: { state: { status: 'empty' } },
};

export const Unauthorized: Story = {
  args: { state: { status: 'error', error: new HttpError(401, 'Unauthorized') } },
};
