import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type Profile } from '@/entities/profile';
import { HttpClientProvider, HttpError, type HttpClientType as HttpClient } from '@/shared/api';
import { ProfileForm } from './profile-form';

type HttpCall = (path: string, ...rest: unknown[]) => Promise<unknown>;

const PROFILE: Profile = {
  name: '홍길동',
  englishName: 'Gildong Hong',
  headline: '한두 문장으로 나를 소개합니다.',
  bio: '첫 문단에 **굵은 글자**가 있습니다.\n\n둘째 문단입니다.',
};

function withHttp(put: HttpCall) {
  const http = { put } as unknown as HttpClient;

  return (Story: () => React.ReactElement) => (
    <HttpClientProvider client={http}>
      <QueryClientProvider client={new QueryClient()}>
        <div className="w-full max-w-[560px]">
          <Story />
        </div>
      </QueryClientProvider>
    </HttpClientProvider>
  );
}

const put = fn<HttpCall>((_path, body) => Promise.resolve(body));
const onClose = fn();

const meta = {
  title: 'Features/EditProfile/ProfileForm',
  component: ProfileForm,
  decorators: [withHttp(put)],
  args: { profile: PROFILE, onClose },
  beforeEach: () => {
    put.mockClear();
    onClose.mockClear();
  },
} satisfies Meta<typeof ProfileForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};

export const Empty: Story = {
  name: '소개가 없으면 빈 칸으로 열리고 저장할 수 없다',
  tags: ['!dev'],
  args: { profile: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: '이름' })).toHaveValue('');
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

export const SavesAllFields: Story = {
  name: '고친 값을 네 필드 모두 담아 저장하고 닫는다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByRole('textbox', { name: '이름' });

    await userEvent.clear(name);
    await userEvent.type(name, '김철수');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await expect(put).toHaveBeenCalledWith('/profile', { ...PROFILE, name: '김철수' }, expect.anything());
    await expect(onClose).toHaveBeenCalledOnce();
  },
};

export const BlankFieldCannotSave: Story = {
  name: '한 칸이라도 비거나 공백뿐이면 저장할 수 없다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    const englishName = canvas.getByRole('textbox', { name: '영어 이름' });

    await userEvent.clear(englishName);
    await userEvent.type(englishName, '   ');

    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

export const HeadlineTooLong: Story = {
  name: '헤드라인이 200자를 넘으면 글자 수로 알리고 저장할 수 없다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    const headline = canvas.getByRole('textbox', { name: /헤드라인/ });

    await userEvent.clear(headline);
    await userEvent.click(headline);
    await userEvent.paste('a'.repeat(201));

    await expect(canvas.getByText('201 / 200')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

export const Cancel: Story = {
  name: 'Cancel은 저장하지 않고 닫는다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));

    await expect(onClose).toHaveBeenCalledOnce();
    await expect(put).not.toHaveBeenCalled();
  },
};

export const Failed: Story = {
  name: '저장하지 못하면 알리고 고친 값을 남긴 채 열어 둔다',
  tags: ['!dev'],
  decorators: [withHttp(() => Promise.reject(new HttpError(503, 'Service Unavailable')))],
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByRole('textbox', { name: '이름' });

    await userEvent.clear(name);
    await userEvent.type(name, '김철수');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));

    await expect(await canvas.findByRole('alert')).toHaveTextContent('소개를 저장하지 못했습니다.');
    await expect(name).toHaveValue('김철수');
    await expect(onClose).not.toHaveBeenCalled();
  },
};
