import { type ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import { EditProfileButton, ProfileForm } from '@/features/edit-profile';
import { GITHUB_PROFILE_URL } from '@/features/terminal-browse';
import { type Profile, useProfile } from '@/entities/profile';
import { PROJECTS, type Project } from '@/entities/project';
import { useViewer } from '@/entities/session';
import { useDocumentTitle } from '@/shared/lib';
import { type BioRun, toBioParagraphs } from '../model/bio';

const HOVER_MOTION = 'transition-transform duration-[600ms] ease-[cubic-bezier(0.2,0.7,0.3,1)] motion-reduce:transition-none';

const HOVER_SHIFT = `${HOVER_MOTION} group-hover:-translate-x-1.5 group-hover:-translate-y-1.5 group-has-focus-visible:-translate-x-1.5 group-has-focus-visible:-translate-y-1.5`;

const HOVER_LIFT = `${HOVER_MOTION} group-hover:-translate-y-1 group-has-focus-visible:-translate-y-1`;

/** stretched link: 제목 링크의 ::after가 article 전체를 덮어 카드 어디를 눌러도 이동한다. */
const CARD_LINK =
  'focus:outline-none after:absolute after:-inset-2.5 after:z-10 after:rounded-[18px] focus-visible:after:ring-2 focus-visible:after:ring-accent';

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

function BioParagraph({ runs }: { runs: BioRun[] }) {
  return (
    <p className="whitespace-pre-line">
      {runs.map((run, index) =>
        run.strong ? (
          <strong key={index} className="font-semibold text-text-primary">
            {run.text}
          </strong>
        ) : (
          run.text
        ),
      )}
    </p>
  );
}

const CONTACT_EMAIL = 'jmsavemail@gmail.com';

const CONTACT_LINK =
  'inline-flex size-8 items-center justify-center rounded-md transition-colors hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none';

function MailIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[19.6px]">
      <rect x="1.5" y="5" width="21" height="15" rx="2.5" fill="currentColor" />
      <path
        d="M5 9l7 5 7-5"
        fill="none"
        className="stroke-page-background"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-[18px]">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
      />
    </svg>
  );
}

function ContactLinks() {
  return (
    <p className="-my-0.5 mr-[4.5px] flex shrink-0 text-text-muted">
      <a href={`mailto:${CONTACT_EMAIL}`} aria-label="Email" title={CONTACT_EMAIL} className={CONTACT_LINK}>
        <MailIcon />
      </a>
      <a href={GITHUB_PROFILE_URL} target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub" className={CONTACT_LINK}>
        <GitHubIcon />
      </a>
    </p>
  );
}

function ProfileHeader({ profile, action }: { profile: Profile; action: ReactNode }) {
  return (
    <header className="min-w-0 wrap-anywhere">
      <div className="flex items-start justify-between gap-3">
        <h1 className="-mt-[7px] -ml-[0.05em] min-w-0 text-headline-lg font-medium tracking-[-0.03em]">{profile.name}</h1>
        {action && <span className="mt-3">{action}</span>}
      </div>
      <div className="mt-[4.5px] flex max-w-[46ch] items-center justify-between gap-3">
        <p className="ml-[7.5px] min-w-0 font-mono text-[15px] text-text-muted">{profile.englishName}</p>
        <ContactLinks />
      </div>
      <div className="mt-[22px] grid max-w-[46ch] gap-[22px] leading-[1.85] text-pretty break-keep text-text-secondary">
        {toBioParagraphs(profile.bio).map((runs, index) => (
          <BioParagraph key={index} runs={runs} />
        ))}
      </div>
    </header>
  );
}

const STICKY_BELOW_HEADER = 'lg:sticky lg:top-[calc(var(--spacing-header)+48px)] lg:self-start';

/** 넓은 화면에서는 두 열 사이 여백에 세로로 세운다. 아래에서 위로 읽히도록 뒤집는다. */
const RAIL =
  'flex items-center gap-3 font-mono text-label-sm uppercase tracking-[0.2em] text-text-primary after:h-px after:flex-1 after:bg-plate-line lg:rotate-180 lg:[writing-mode:vertical-rl] lg:after:h-14 lg:after:w-px lg:after:flex-none';

function MissingProfile({ action }: { action: ReactNode }) {
  return (
    <header className="flex min-w-0 items-center gap-2 text-text-muted">
      소개를 아직 쓰지 않았습니다.
      {action}
    </header>
  );
}

function ProfileSlot() {
  const owner = useViewer() === 'owner';
  const { data, isSuccess } = useProfile();
  const [editing, setEditing] = useState(false);
  const [returnFocus, setReturnFocus] = useState(false);
  const profile = data?.profile ?? null;
  const edit = owner && <EditProfileButton onClick={() => setEditing(true)} autoFocus={returnFocus} />;

  function closeEditor() {
    setEditing(false);
    setReturnFocus(true);
  }

  if (editing) {
    return (
      <header className="min-w-0">
        <ProfileForm profile={profile} onClose={closeEditor} />
      </header>
    );
  }
  if (!profile) return owner && isSuccess ? <MissingProfile action={edit} /> : null;

  return <ProfileHeader profile={profile} action={edit} />;
}

export function AboutPage() {
  useDocumentTitle('About');

  return (
    <main className="mx-auto grid max-w-[1152px] gap-14 px-gutter pb-20 pt-12 lg:grid-cols-2 lg:gap-20 lg:px-14 lg:pb-28 lg:pt-18">
      <ProfileSlot />

      <section
        aria-labelledby="about-projects"
        className="grid min-w-0 content-start gap-6 lg:col-start-2 lg:-ml-12 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-x-7"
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
