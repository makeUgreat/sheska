import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpClientProvider, type HttpClientType as HttpClient } from '@/shared/api';
import { DeleteMemoButton } from './delete-memo-button';

type HttpCall = (path: string, ...rest: unknown[]) => Promise<unknown>;

const NEVER_SETTLES = () => new Promise<never>(() => undefined);

const MEMO = {
  memoId: 'memo-1',
  body: 'Phoenix trace에서 요약 재생성 횟수 확인할 것\n- summary.regenerate span',
  createdAt: '2026-12-09T02:05:00.000Z',
};

function withHttp(remove: HttpCall) {
  const http = { delete: remove } as unknown as HttpClient;

  return (Story: () => React.ReactElement) => (
    <HttpClientProvider client={http}>
      <QueryClientProvider client={new QueryClient()}>
        <Story />
      </QueryClientProvider>
    </HttpClientProvider>
  );
}

const remove = fn<HttpCall>(() => Promise.resolve(undefined));

const meta = {
  title: 'Features/DeleteMemo/DeleteMemoButton',
  component: DeleteMemoButton,
  args: { memo: MEMO },
  decorators: [withHttp(remove)],
  beforeEach: () => {
    remove.mockClear();
  },
} satisfies Meta<typeof DeleteMemoButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Idle: Story = {};

export const Asking: Story = {
  name: '휴지통을 누르면 지울 메모를 보이며 팝업으로 한 번 더 묻는다',
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '메모 지우기' }));

    const dialog = screen.getByRole('alertdialog', { name: '이 메모를 지울까요?' });
    await expect(dialog).toHaveTextContent('Phoenix trace에서 요약 재생성 횟수 확인할 것');
    await expect(dialog).toHaveTextContent('되돌릴 수 없습니다');
    await expect(screen.getByRole('button', { name: '그만두기' })).toHaveFocus();
    await expect(remove).not.toHaveBeenCalled();
  },
};

export const Cancelled: Story = {
  name: '그만두기를 누르면 지우지 않고 닫는다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '메모 지우기' }));
    await userEvent.click(screen.getByRole('button', { name: '그만두기' }));

    await expect(screen.queryByRole('alertdialog')).toBeNull();
    await expect(remove).not.toHaveBeenCalled();
  },
};

export const Deleted: Story = {
  name: '삭제를 누르면 메모를 지우고 닫는다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '메모 지우기' }));
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));

    await expect(remove).toHaveBeenCalledWith('/memos/memo-1');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  },
};

export const Deleting: Story = {
  name: '지우는 동안 두 버튼을 막는다',
  tags: ['!dev'],
  decorators: [withHttp(NEVER_SETTLES)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '메모 지우기' }));
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));

    await expect(screen.getByRole('button', { name: '그만두기' })).toBeDisabled();
    await expect(screen.getByRole('button', { name: '지우는 중...' })).toBeDisabled();
  },
};
