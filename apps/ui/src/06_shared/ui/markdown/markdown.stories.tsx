import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AttachmentBaseUrlProvider } from './attachment-base-url';
import { Markdown } from './markdown';

/** 상세 화면의 본문은 읽기 컬럼 폭 안에 놓인다. 줄 길이와 넘침은 이 폭에서 봐야 의미가 있다. */
const meta = {
  title: 'Shared/Markdown',
  component: Markdown,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-measure max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Markdown>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Prose: Story = {
  args: {
    body: [
      '# 문서 제목',
      '',
      '본문 한 문단은 `text-body-md`와 보조 텍스트 색을 쓴다.',
      '',
      '## 목록',
      '',
      '- 첫 항목',
      '- 둘째 항목',
      '  - 중첩된 항목',
      '',
      '1. 순서 있는 첫 항목',
      '2. 순서 있는 둘째 항목',
      '',
      '> 인용은 문단마다 `>` 기호를 붙이고 들여 쓴다.',
      '',
      '---',
      '',
      '자세한 내용은 https://example.com/docs 를 본다.',
    ].join('\n'),
  },
};

export const LooseList: Story = {
  args: {
    body: ['- 빈 줄로 나뉜 항목', '', '- 같은 간격으로 보여야 한다'].join('\n'),
  },
};

export const TableAndCode: Story = {
  args: {
    body: [
      '| Option | Default |',
      '| --- | --- |',
      '| `retry` | 3 |',
      '| `timeout` | 30s |',
      '',
      '```ts',
      'const client = createClient({ retry: 3 });',
      '```',
      '',
      '- [x] 끝난 일',
      '- [ ] ~~폐기된~~ 남은 일',
    ].join('\n'),
  },
};

export const CodeFences: Story = {
  args: {
    body: [
      '등록한 언어는 token ink 네 단계로 나뉘고, 언어를 적지 않은 fence는 그대로 둔다.',
      '',
      '```ts',
      '// 재시도 횟수만 바꾼다',
      "import { createClient } from '@sheska/api';",
      '',
      'export async function loadPost(id: number) {',
      '  const client = createClient({ retry: 3 });',
      '  return client.get(`/posts/${id}`);',
      '}',
      '```',
      '',
      '```bash',
      '# 정적 검사를 한 번에 돌린다',
      'pnpm exec turbo run lint typecheck --filter=@sheska/ui',
      '```',
      '',
      '```json',
      '{ "retry": 3, "timeout": "30s" }',
      '```',
      '',
      '```',
      'GET /posts/293 200 41ms',
      '```',
    ].join('\n'),
  },
};

/** Page 제목이 `<h1>`이므로 모든 heading이 한 단계씩 내려가고, `######`만 `#####`와 같은 `<h6>`에 남는다. */
export const Headings: Story = {
  args: {
    body: [
      '# 최상위 heading',
      '',
      '`#`은 `##`보다 한 단계 크게 그린다.',
      '',
      '## 섹션 heading',
      '',
      '### 셋째 단계',
      '',
      '#### 넷째 단계',
      '',
      '##### 다섯째 단계',
      '',
      '###### 여섯째 단계',
      '',
      '밑줄 표기 heading',
      '=================',
    ].join('\n'),
  },
};

/**
 * 제목에 hover하면 그 섹션 밖이 흐려지고, 제목을 누르면 고정된다.
 * 다른 제목을 누르면 고정이 옮겨 가고, 제목 밖을 누르거나 Esc를 누르면 풀린다.
 */
export const SectionFocus: Story = {
  args: {
    body: [
      '첫 제목 앞의 글은 어느 섹션에도 들지 않는다.',
      '',
      '# 임베딩 서버 고르기',
      '',
      '노트를 벡터로 바꾸는 서버를 정해야 했다.',
      '',
      '## 후보',
      '',
      '- 둘 다 OpenAI 호환 API를 낸다',
      '- 둘 다 컨테이너 이미지가 있다',
      '',
      '### Ollama',
      '',
      'llama.cpp 기반이고 `limits.cpu`를 걸면 스로틀링이 잦았다.',
      '',
      '#### 양자화 비교',
      '',
      'Q8_0은 BF16보다 1.7배 빨랐다.',
      '',
      '##### 메모',
      '',
      '`#####`는 섹션을 열지 않고 `####` 섹션 안의 글로 남는다.',
      '',
      '### TEI',
      '',
      'batch 처리가 기본이라 긴 노트에서 유리했다.',
      '',
      '## 결론',
      '',
      'TEI를 쓴다.',
      '',
      '# 다음 단계',
      '',
      '재시도 주인을 정한다.',
    ].join('\n'),
  },
};

export const InlineFormatting: Story = {
  args: {
    body: [
      '**굵게**, *기울임*, ***둘 다***, `inline code`, ~~취소선~~을 한 문단에 섞는다.',
      '',
      '[이름 붙인 링크](https://example.com)와 맨 URL https://example.com/docs 는 같은 링크 색을 쓴다.',
      '',
      'Vault는 Obsidian 문법이라 물결표 하나는 취소선이 아니다: 1~2장 그리고 3~4장.',
      '',
      '줄 끝에 공백 두 개를 두면  ',
      '줄바꿈이 된다.',
    ].join('\n'),
  },
};

export const Footnotes: Story = {
  args: {
    body: [
      '## 핸드셰이크',
      '',
      'TLS 종단 지점으로서 HTTPS 요청을 처리할 때 따르는 프로토콜 원리는 같다.[^tls] 장비가 뒤쪽 서버를 대신해 여는 진입점도 같은 원리를 따른다.[^vip]',
      '',
      '같은 출처를 다시 가리킬 수도 있다.[^tls]',
      '',
      '[^tls]: IETF [RFC 8446 (TLS 1.3)](https://datatracker.ietf.org/doc/html/rfc8446). *ClientHello*의 server_name을 바탕으로 서버가 인증서를 고른다.',
      '[^vip]: 가상 IP(VIP)와 서비스 포트의 조합이다.',
      '',
      '    둘째 문단도 같은 각주에 들여 쓴다.',
    ].join('\n'),
  },
};

/** 다른 노트를 가리키는 link는 API가 대상을 돌려주기 전까지 점선 밑줄의 unresolved로 남는다. */
export const WikiLinks: Story = {
  args: {
    body: [
      '[[feature-sliced-design]]처럼 label이 없으면 target을 그대로 보여준다.',
      '',
      '[[feature-sliced-design|FSD]]처럼 pipe 뒤에 label을 적으면 label만 보인다.',
      '',
      '[[feature-sliced-design#레이어 모델]]은 heading anchor를 떼고 노트 이름만 보인다.',
      '',
      '- **[[20260909153815|Dual Write Problem]]** 강조 안에 있어도 같다.',
      '',
      '| 노트 | 요약 |',
      '| --- | --- |',
      '| [[20260829133959\\|커널 스레드]] | 표 안에서는 pipe를 escape한다 |',
      '',
      'Embed ![[diagram.png]]는 아직 그리지 않아 원문으로 남고, `[[inline code]]` 안은 건드리지 않는다.',
    ].join('\n'),
  },
};

/** 같은 본문 안의 block을 가리키는 참조는 API 없이 그 block으로 이동하는 링크가 된다. */
export const BlockReferences: Story = {
  args: {
    body: [
      '- [[#^c58057|의존성 배열]]은 인용 전체로 간다.',
      '- [[#^e23126|둘째 항목]]은 목록 항목 하나로 간다.',
      '- [[#^a1b2c3|문단]]은 문단 하나로 간다.',
      '- [[#^missing|없는 block]]은 이동할 곳이 없어 unresolved로 남는다.',
      '',
      '> 의존성 배열이 바뀔 때만 effect가 다시 돈다.',
      '> ^c58057',
      '',
      '- 첫 항목',
      '- 둘째 항목 ^e23126',
      '',
      '표시는 본문에서 지워지고 이 문단의 anchor로 남는다. ^a1b2c3',
    ].join('\n'),
  },
};

/**
 * Callout은 면 없이 type 색의 왼쪽 선으로 그린다. 색은 기본, 강조, 주의 세 묶음이다.
 * `-`는 접힌 채로, `+`는 펼친 채로 시작한다. 안의 목록과 code fence는 본문과 같은 규칙을 따른다.
 */
export const Callout: Story = {
  args: {
    body: [
      '> [!note] 재시도 정책',
      '> 재시도는 지수 백오프로 한다.',
      '>',
      '> - 첫 재시도는 1초 뒤',
      '> - 이후 두 배씩 늘린다',
      '>',
      '> ```ts',
      '> const delay = 2 ** attempt * 1000;',
      '> ```',
      '',
      '> [!info]- 먼저 알아 둘 용어',
      '> - **fencing token**: 더 오래된 번호의 쓰기를 거부하게 하는 번호',
      '> - **UUIDv7**: 앞부분에 생성 시각이 들어가는 UUID',
      '',
      '> [!tip]+ 캐시 비우기',
      '> 배포 뒤 화면이 그대로면 `pnpm cache:clear`를 먼저 돌린다.',
      '',
      '> [!warning] 운영 DB에 직접 연결하지 않는다',
      '> 로컬에서는 가짜 값만 쓴다.',
      '',
      '> [!NOTE]',
      '> 제목 없는 callout은 type label만 남는다.',
    ].join('\n'),
  },
};

/** 목록이나 callout 안에만 fence가 있어도 highlighter를 불러온다. */
export const NestedCodeFences: Story = {
  args: {
    body: [
      '1. 의존성을 설치한다.',
      '',
      '   ```bash',
      '   pnpm install',
      '   ```',
      '',
      '2. 설정을 바꾼다.',
      '',
      '   ```ts',
      '   export const retry = 3;',
      '   ```',
    ].join('\n'),
  },
};

/** 수식이 있는 글에서만 KaTeX를 불러온다. 한 줄에서 닫은 `$$`도 display로 그리고, 본문 폭을 넘는 수식 block은 자기 안에서 가로로 스크롤한다. */
export const Math: Story = {
  args: {
    body: [
      '관계 수는 $1:1$, $1:N$, $M:N$으로 달랐다. 비교 횟수는 $N \\times M$에서 $N + M$으로 줄었다.',
      '',
      '$$a \\cdot b = |a| \\times |b| \\times \\cos(\\theta)$$',
      '',
      '- 목록 안의 수식: $\\text{RRF score} = \\sum \\frac{1}{k + \\text{rank}}$',
      '\t- 각 검색에서 몇 등이었는지만 본다',
      '\t\t$$\\text{RRF score} = \\sum \\frac{1}{k + \\text{rank}}$$',
      '',
      '$$',
      '\\sum_{i=1}^{n} \\frac{1}{k + \\text{rank}_i} + \\sum_{j=1}^{m} \\frac{1}{k + \\text{rank}_j} + \\sum_{l=1}^{p} \\frac{1}{k + \\text{rank}_l} + \\sum_{q=1}^{r} \\frac{1}{k + \\text{rank}_q}',
      '$$',
    ].join('\n'),
  },
};

/** 본문 폭을 넘는 내용이 페이지를 넓히지 않는지 본다. 긴 URL은 줄을 넘기고, 넓은 표는 칸 안에서 줄을 바꾸고, 긴 코드 줄은 코드 블록 안에서 가로로 스크롤한다. */
export const LongContent: Story = {
  args: {
    body: [
      '참고 문서: https://example.com/a/very/long/path/that/does/not/fit/in/the/reading/column/at/all?with=query&and=more',
      '',
      '| 설정 | 기본값 | 허용 범위 | 설명 | 적용 시점 | 비고 |',
      '| --- | --- | --- | --- | --- | --- |',
      '| `connectionTimeoutMilliseconds` | 30000 | 1000 ~ 120000 | 연결을 기다리는 최대 시간 | 재시작 후 | 운영 환경에서만 |',
      '',
      '```ts',
      "export const client = createClient({ baseUrl: 'https://api.example.com', retry: 3, timeout: 30_000, headers: { accept: 'application/json' } });",
      '```',
    ].join('\n'),
  },
};

/** 저장소를 옆의 `fixtures` 폴더로 두고 없는 파일을 가리켜 대체 이미지를 본다. 지정 폭이 본문보다 넓어도 본문 폭에 맞춰 줄어야 한다. */
export const Images: Story = {
  decorators: [
    (Story) => (
      <AttachmentBaseUrlProvider baseUrl={new URL('fixtures', import.meta.url).href}>
        <Story />
      </AttachmentBaseUrlProvider>
    ),
  ],
  args: {
    body: [
      '불러오지 못한 이미지는 대체 이미지로 바뀐다.',
      '',
      '![도식](att/diagram.png)',
      '',
      '![본문보다 넓게 지정한 이미지|1360](att/wide.png)',
      '',
      'wiki embed는 그리지 않는다: ![[att/wiki.png]]',
    ].join('\n'),
  },
};

const LIST_CODE_SPACING_BODY = [
  '본문 문단 사이의 코드 블록은 본문 간격을 쓴다.',
  '',
  '```bash',
  'pnpm install',
  '```',
  '',
  '1. 의존성을 설치한다.',
  '',
  '   ```bash',
  '   pnpm install',
  '   ```',
  '',
  '2. 설정을 바꾼다.',
].join('\n');

async function listCodeSpacing(canvas: { getByText: (text: string) => HTMLElement }) {
  await document.fonts.ready;
  const bodyText = canvas.getByText('본문 문단 사이의 코드 블록은 본문 간격을 쓴다.');
  const itemText = canvas.getByText('의존성을 설치한다.');
  const nextItemText = canvas.getByText('설정을 바꾼다.');
  const topLevelBlock = bodyText.nextElementSibling;
  const listBlock = itemText.nextElementSibling;
  if (!topLevelBlock || !listBlock) throw new Error('the spacing fixture is not rendered');

  const box = (element: Element) => element.getBoundingClientRect();
  return {
    bodyTextToBlock: box(topLevelBlock).top - box(bodyText).bottom,
    itemTextToBlock: box(listBlock).top - box(itemText).bottom,
    blockToNextItem: box(nextItemText).top - box(listBlock).bottom,
  };
}

export const CodeBlockInListIsTighterThanBody: Story = {
  name: '항목 안 코드 블록은 본문 간격보다 좁게 붙는다',
  tags: ['!dev'],
  args: { body: LIST_CODE_SPACING_BODY },
  play: async ({ canvas }) => {
    const spacing = await listCodeSpacing(canvas);

    await expect(spacing.blockToNextItem).toBeLessThan(spacing.bodyTextToBlock);
  },
};

export const CodeBlockInListStaysWithItsItem: Story = {
  name: '항목 안 코드 블록은 다음 항목보다 자기 항목에 가깝다',
  tags: ['!dev'],
  args: { body: LIST_CODE_SPACING_BODY },
  play: async ({ canvas }) => {
    const spacing = await listCodeSpacing(canvas);

    await expect(spacing.itemTextToBlock).toBeLessThan(spacing.blockToNextItem);
  },
};
