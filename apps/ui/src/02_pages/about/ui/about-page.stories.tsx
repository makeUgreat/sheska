import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { type Profile } from '@/entities/profile';
import { HttpClientProvider, type HttpClientType as HttpClient } from '@/shared/api';
import { AboutPage } from './about-page';
import { ProjectPage } from './project-page';

const PROFILE: Profile = {
  name: '김진명',
  englishName: 'hash_kim',
  headline: '좋은 설계는 사람과 AI 모두에게 통한다고 생각합니다. 요즘은 그 판단을 감이 아닌 숫자로 확인하는 일에 관심이 있습니다.',
  bio: [
    '개발을 하면서 자주 마주하는 질문은 지금 만든 구조를 내년에도 부담 없이 고칠 수 있는가입니다. 그래서 그동안은 나와 동료가 이해하고 수정하기 좋은 코드를 기준으로 **의존성 관리**, **도메인 모델 설계**, **명확한 계약**을 살펴 왔습니다.',
    '최근에는 AI와 함께 개발하는 비중이 커지면서 사람보다 AI가 다루기 좋은 코드를 짜는 편이 더 맞다고 생각하게 되었습니다. 흥미로운 건 막상 시도해 보니 **사람에게 좋은 설계가 AI에게도 유리하게 작용**한다는 점입니다. 의존성이 정리되어 있으면 AI가 볼 범위가 좁아지고 도메인 모델은 맥락을 전달하며 명확한 계약은 결과의 일관성을 지켜줍니다. 그래서 무엇이 좋은 설계인지 고민하고 판단하는 역량이 여전히(더 정확히는 아직은) 가치있다고 여깁니다.',
    '다만 코드 안쪽을 잘 정리하는 것만으로는 실제 운영 환경의 안정성까지 다 지키기 어렵습니다. 여러 서비스가 네트워크를 넘어 맞물려 돌아가는 환경에서는 **분산 시스템**에 대한 이해가 필요하고 AI가 시스템의 실제 상태를 읽는 눈이 되어줄 **관측 가능성**도 함께 챙겨야 한다고 느낍니다.',
    '여기에 더해 AI가 내놓는 결과의 품질을 감이 아니라 근거로 판단하는 기준도 중요해졌습니다. **LLM Eval**을 직접 다뤄보면서는 로그와 지표를 보던 기술통계만으로는 부족해 추론통계의 필요성을 크게 느꼈고 이를 위해 **통계학**도 판단의 도구로 익히고 있습니다.',
  ].join('\n\n'),
};

function withProfile(profile: Profile | null): Decorator {
  const http = { get: () => Promise.resolve({ profile }) } as unknown as HttpClient;

  return (Story) => (
    <HttpClientProvider client={http}>
      <QueryClientProvider client={new QueryClient()}>
        <Story />
      </QueryClientProvider>
    </HttpClientProvider>
  );
}

const withAboutRoutes: Decorator = (Story) => (
  <MemoryRouter initialEntries={['/about']}>
    <Routes>
      <Route path="/about" element={<Story />} />
      <Route path="/about/:slug" element={<ProjectPage />} />
    </Routes>
  </MemoryRouter>
);

const meta = {
  title: 'Pages/About/AboutPage',
  component: AboutPage,
  decorators: [withAboutRoutes, withProfile(PROFILE)],
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof AboutPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ShowsProfileInPlace: Story = {
  name: '이름, 영어 이름, 헤드라인, 자기소개를 각 자리에 그리고 **는 굵게 그린다',
  tags: ['!dev'],
  play: async ({ canvas }) => {
    const heading = await canvas.findByRole('heading', { level: 1 });

    await expect(heading).toHaveTextContent('김진명 hash_kim');
    await expect(canvas.getByText(/^좋은 설계는 사람과 AI 모두에게/)).toBeVisible();
    await expect(canvas.getByText('의존성 관리').tagName).toBe('STRONG');
    await expect(canvas.queryByText(/\*\*/)).toBeNull();
  },
};

export const WithoutProfile: Story = {
  name: '소개를 아직 저장하지 않았으면 머리 없이 프로젝트 목록만 그린다',
  tags: ['!dev'],
  decorators: [withProfile(null)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { level: 2, name: /Projects/ })).toBeVisible();
    await expect(canvas.queryByRole('heading', { level: 1 })).toBeNull();
  },
};

export const CardLinkNamesOnlyTheProject: Story = {
  name: '카드 링크는 서비스 이름으로만 읽힌다',
  tags: ['!dev'],
  play: async ({ canvas }) => {
    const links = canvas.getAllByRole('link');

    await expect(links.map((link) => link.textContent)).toEqual(['Sheska', 'Siru', 'Nocap', 'Home Cluster']);
    await expect(canvas.getByRole('link', { name: 'Nocap' })).toHaveAttribute('href', '/about/nocap');
  },
};

export const PreviewClickOpensProject: Story = {
  name: '카드의 미리보기를 눌러도 그 서비스 링크가 눌린다',
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    const preview = canvas.getByRole('img', { name: 'Nocap 미리보기' });
    preview.scrollIntoView({ block: 'center' });
    const { x, y, width, height } = preview.getBoundingClientRect();
    const hit = document.elementFromPoint(x + width / 2, y + height / 2);

    await expect(hit).toBe(canvas.getByRole('link', { name: 'Nocap' }));

    await userEvent.click(hit as Element);

    await expect(await canvas.findByRole('heading', { level: 1, name: 'Nocap' })).toBeVisible();
    await expect(canvas.getByText(/소개글은 아직 준비 중이에요/)).toBeVisible();
  },
};
