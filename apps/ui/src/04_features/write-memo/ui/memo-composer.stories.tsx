import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpClientProvider, HttpError, type HttpClientType as HttpClient } from '@/shared/api';
import { MemoComposer } from './memo-composer';

type HttpCall = (path: string, ...rest: unknown[]) => Promise<unknown>;

const WRITTEN = { memoId: 'memo-1', body: '오늘 할 일', createdAt: '2026-12-09T05:20:00.000Z' };

function withHttp(post: HttpCall) {
  const http = { post } as unknown as HttpClient;

  return (Story: () => React.ReactElement) => (
    <HttpClientProvider client={http}>
      <QueryClientProvider client={new QueryClient()}>
        <div className="w-[700px] max-w-full">
          <Story />
        </div>
      </QueryClientProvider>
    </HttpClientProvider>
  );
}

const meta = {
  title: 'Features/WriteMemo/MemoComposer',
  component: MemoComposer,
  decorators: [withHttp(() => Promise.resolve(WRITTEN))],
} satisfies Meta<typeof MemoComposer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Idle: Story = {};

export const BlankCannotSave: Story = {
  name: '빈 칸이나 공백뿐이면 저장할 수 없다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.type(canvas.getByRole('textbox', { name: 'Memo' }), '   ');
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

const post = fn<HttpCall>(() => Promise.resolve(WRITTEN));

export const SaveWithShortcut: Story = {
  name: 'Ctrl Enter로 쓴 그대로 저장하고 칸을 비운다',
  tags: ['!dev'],
  decorators: [withHttp(post)],
  play: async ({ canvas, userEvent }) => {
    post.mockClear();
    const textbox = canvas.getByRole('textbox', { name: 'Memo' });

    await userEvent.type(textbox, '  오늘 할 일 ');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');

    await expect(post).toHaveBeenCalledWith('/memos', { body: '  오늘 할 일 ' }, expect.anything());
    await expect(textbox).toHaveValue('');
  },
};

export const TooLong: Story = {
  name: '10,000자를 넘으면 글자 수로 알리고 저장할 수 없다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'Memo' }));
    await userEvent.paste('a'.repeat(10_001));

    await expect(canvas.getByText('10,001 / 10,000')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

export const Failed: Story = {
  name: '저장하지 못하면 알리고 쓴 글을 남긴다',
  tags: ['!dev'],
  decorators: [withHttp(() => Promise.reject(new HttpError(500, 'Server error')))],
  play: async ({ canvas, userEvent }) => {
    const textbox = canvas.getByRole('textbox', { name: 'Memo' });

    await userEvent.type(textbox, '오늘 할 일');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await expect(await canvas.findByRole('alert')).toHaveTextContent('메모를 저장하지 못했습니다.');
    await expect(textbox).toHaveValue('오늘 할 일');
  },
};
