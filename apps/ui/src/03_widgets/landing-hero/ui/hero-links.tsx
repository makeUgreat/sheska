import { Link } from 'react-router-dom';
import { useSeason } from '@/shared/lib';
import { SantaHat } from './winter/santa-hat';

const SURFACE =
  'grid h-10 w-10 place-items-center rounded-md text-text-muted transition-colors ' +
  'hover:text-text-primary focus-visible:text-text-primary focus-visible:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-page-background';

const BADGE_CLIP = 'M10.7 2h2.6a1.2 1.2 0 0 1 1.2 1.2v1.6a1.2 1.2 0 0 1-1.2 1.2h-2.6a1.2 1.2 0 0 1-1.2-1.2V3.2a1.2 1.2 0 0 1 1.2-1.2Z';
const BADGE_CARD =
  'M6 4h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm5.2 2.8h1.6a.6.6 0 0 1 0 1.2h-1.6a.6.6 0 0 1 0-1.2Z';
const BADGE_HOLDER =
  'M12 9.3a2.1 2.1 0 0 1 0 4.2a2.1 2.1 0 0 1 0-4.2ZM8.6 16.6a3.4 2.5 0 0 1 6.8 0ZM9.7 18.4h4.6a.7.7 0 0 1 0 1.4h-4.6a.7.7 0 0 1 0-1.4Z';

function PostsIcon({ hat }: { hat: boolean }) {
  return (
    <svg aria-hidden="true" className="h-6 w-6 overflow-visible" viewBox="0 0 24 24">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 9h8v1.75H8Zm0 4h8v1.75H8Zm0-8h4v1.75H8Z"
      />
      {hat && <SantaHat transform="translate(1.4 -3.6) rotate(-14 6 6)" />}
    </svg>
  );
}

/**
 * 목걸이 명함. posts와 같은 16×20 칸과 모서리 반지름 2를 써서 부피감을 맞췄다.
 * 고리는 카드와 겹치므로 evenodd 경로에 넣으면 겹친 곳이 뚫린다. 그래서 따로 칠한다.
 */
function AboutIcon({ hat }: { hat: boolean }) {
  return (
    <svg aria-hidden="true" className="h-6 w-6 overflow-visible" viewBox="0 0 24 24">
      <path fill="currentColor" d={BADGE_CLIP} />
      <path fill="currentColor" fillRule="evenodd" d={BADGE_CARD + BADGE_HOLDER} />
      {hat && <SantaHat transform="translate(6 -3.6) rotate(-8 6 6)" />}
    </svg>
  );
}

/**
 * 터미널 창 윗변 바로 위에 놓는다.
 * 그림의 오른쪽 끝을 창 끝에서 24px 안쪽에 둔다.
 * 그림은 40px 칸 가운데에 있어 칸 끝보다 8px 안쪽이므로 칸은 16px만 들인다.
 */
export function HeroLinks({
  articlesHref,
  aboutHref,
  commands,
  onPreview,
}: {
  articlesHref: string;
  aboutHref: string;
  /** 링크마다 같은 페이지를 여는 터미널 명령. */
  commands: { posts: string; about: string };
  /** 링크에 마우스나 focus가 올라가면 그 명령을, 떠나면 undefined를 넘긴다. */
  onPreview: (command: string | undefined) => void;
}) {
  const winter = useSeason() === 'winter';
  const previewOf = (command: string) => ({
    onMouseEnter: () => onPreview(command),
    onMouseLeave: () => onPreview(undefined),
    onFocus: () => onPreview(command),
    onBlur: () => onPreview(undefined),
  });

  return (
    <nav aria-label="Links" className="absolute bottom-full right-4 mb-1 flex gap-1">
      <Link to={articlesHref} aria-label="posts" className={SURFACE} {...previewOf(commands.posts)}>
        <PostsIcon hat={winter} />
      </Link>
      <Link to={aboutHref} aria-label="about" className={SURFACE} {...previewOf(commands.about)}>
        <AboutIcon hat={winter} />
      </Link>
    </nav>
  );
}
