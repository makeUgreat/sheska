import { Link } from 'react-router-dom';
import { PROJECTS, type Project } from '@/entities/project';
import { PROFILE } from '../model/profile';

const HOVER_MOTION = 'transition-transform duration-[600ms] ease-[cubic-bezier(0.2,0.7,0.3,1)] motion-reduce:transition-none';

const HOVER_SHIFT = `${HOVER_MOTION} group-hover:-translate-x-1.5 group-hover:-translate-y-1.5 group-has-focus-visible:-translate-x-1.5 group-has-focus-visible:-translate-y-1.5`;

const HOVER_LIFT = `${HOVER_MOTION} group-hover:-translate-y-1 group-has-focus-visible:-translate-y-1`;

/** stretched link: 제목 링크의 ::after가 article 전체를 덮어 카드 어디를 눌러도 이동한다. */
const CARD_LINK =
  'focus:outline-none after:absolute after:-inset-2.5 after:rounded-[18px] focus-visible:after:ring-2 focus-visible:after:ring-accent';

const PREVIEW_POSITION = 'absolute left-[9%] top-[11%] w-[106%] max-w-none';

const PREVIEW_IMAGE = {
  window: `${PREVIEW_POSITION} rounded-lg shadow-[0_1px_2px_rgb(16_19_25/0.06),0_18px_40px_-12px_rgb(16_19_25/0.18)] ${HOVER_SHIFT}`,
  diagram: `${PREVIEW_POSITION} ${HOVER_SHIFT}`,
} as const;

function ProjectPreview({ project }: { project: Project }) {
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-linear-160 from-plate to-plate-line ring-1 ring-inset ring-text-primary/5">
      <img src={project.preview} alt={`${project.name} 미리보기`} className={PREVIEW_IMAGE[project.previewStyle]} />
    </div>
  );
}

function ProjectEntry({ project }: { project: Project }) {
  return (
    <article className="group relative grid gap-4">
      <ProjectPreview project={project} />
      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 text-title-lg tracking-[-0.01em]">
            <img
              src={project.logo.src}
              alt={project.logo.alt}
              className={`mr-[7px] inline-block size-[21px] rounded-[5px] align-[-0.1em] ${HOVER_LIFT}`}
            />
            <Link to={`/about/${project.slug}`} className={CARD_LINK}>
              <span className={`inline-block ${HOVER_LIFT}`}>{project.name}</span>
            </Link>
          </h3>
          <p className={`shrink-0 font-mono text-label-sm uppercase text-text-muted ${HOVER_LIFT}`}>{project.category}</p>
        </div>
        <p className={`text-pretty break-keep ${HOVER_LIFT}`}>{project.tagline}</p>
        <p className={`text-body-sm text-pretty break-keep whitespace-pre-line text-text-muted ${HOVER_LIFT}`}>{project.description}</p>
      </div>
    </article>
  );
}

function Strong({ children }: { children: string }) {
  return <strong className="font-semibold text-text-primary">{children}</strong>;
}

function ProfileIntro() {
  return (
    <div className="mt-7 grid max-w-[46ch] gap-[22px] leading-[1.85] text-pretty break-keep text-text-secondary">
      <p className="border-b border-plate-line pb-[22px] text-[20px] leading-[1.65] tracking-[-0.01em] text-text-primary">
        좋은 설계는 사람과 AI 모두에게 통한다고 생각합니다. 요즘은 그 판단을 감이 아닌 숫자로 확인하는 일에 관심이 있습니다.
      </p>
      <p>
        개발을 하면서 자주 마주하는 질문은 지금 만든 구조를 내년에도 부담 없이 고칠 수 있는가입니다. 그래서 그동안은 나와 동료가 이해하고
        수정하기 좋은 코드를 기준으로 <Strong>의존성 관리</Strong>, <Strong>도메인 모델 설계</Strong>, <Strong>명확한 계약</Strong>을 살펴
        왔습니다.
      </p>
      <p>
        최근에는 AI와 함께 개발하는 비중이 커지면서 사람보다 AI가 다루기 좋은 코드를 짜는 편이 더 맞다고 생각하게 되었습니다. 흥미로운 건
        막상 시도해 보니 <Strong>사람에게 좋은 설계가 AI에게도 유리하게 작용</Strong>한다는 점입니다. 의존성이 정리되어 있으면 AI가 볼
        범위가 좁아지고 도메인 모델은 맥락을 전달하며 명확한 계약은 결과의 일관성을 지켜줍니다. 그래서 무엇이 좋은 설계인지 고민하고
        판단하는 역량이 여전히(더 정확히는 아직은) 가치있다고 여깁니다.
      </p>
      <p>
        다만 코드 안쪽을 잘 정리하는 것만으로는 실제 운영 환경의 안정성까지 다 지키기 어렵습니다. 여러 서비스가 네트워크를 넘어 맞물려
        돌아가는 환경에서는 <Strong>분산 시스템</Strong>에 대한 이해가 필요하고 AI가 시스템의 실제 상태를 읽는 눈이 되어줄{' '}
        <Strong>관측 가능성</Strong>도 함께 챙겨야 한다고 느낍니다.
      </p>
      <p>
        여기에 더해 AI가 내놓는 결과의 품질을 감이 아니라 근거로 판단하는 기준도 중요해졌습니다. <Strong>LLM Eval</Strong>을 직접
        다뤄보면서는 로그와 지표를 보던 기술통계만으로는 부족해 추론통계의 필요성을 크게 느꼈고 이를 위해 <Strong>통계학</Strong>도 판단의
        도구로 익히고 있습니다.
      </p>
    </div>
  );
}

const STICKY_BELOW_HEADER = 'lg:sticky lg:top-[calc(var(--spacing-header)+48px)] lg:self-start';

/** 넓은 화면에서는 두 열 사이 여백에 세로로 세운다. 아래에서 위로 읽히도록 뒤집는다. */
const RAIL =
  'flex items-center gap-3 font-mono text-label-sm uppercase tracking-[0.2em] text-text-primary after:h-px after:flex-1 after:bg-plate-line lg:rotate-180 lg:[writing-mode:vertical-rl] lg:after:h-14 lg:after:w-px lg:after:flex-none';

export function AboutPage() {
  return (
    <main className="mx-auto grid max-w-[1152px] gap-14 px-gutter pb-20 pt-12 lg:grid-cols-2 lg:gap-20 lg:px-14 lg:pb-28 lg:pt-18">
      <header>
        <h1 className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <span className="text-headline-lg font-medium tracking-[-0.03em]">{PROFILE.name}</span>{' '}
          <span className="font-mono text-[15px] font-normal text-text-muted">{PROFILE.handle}</span>
        </h1>
        <ProfileIntro />
      </header>

      <section
        aria-labelledby="about-projects"
        className="grid min-w-0 content-start gap-6 lg:-ml-12 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-x-7"
      >
        <h2 id="about-projects" className={`${RAIL} ${STICKY_BELOW_HEADER}`}>
          Projects
          <span className="tabular-nums text-text-muted">{String(PROJECTS.length).padStart(2, '0')}</span>
        </h2>
        <div className="card-list-focus grid gap-14">
          {PROJECTS.map((project) => (
            <ProjectEntry key={project.slug} project={project} />
          ))}
        </div>
      </section>
    </main>
  );
}
