import { GITHUB_PROFILE_URL } from '@/features/terminal-browse';
import { LandingHero } from '@/widgets/landing-hero';

export function LandingPage() {
  return (
    <main>
      <LandingHero articlesHref="/posts" aboutHref="/about" githubHref={GITHUB_PROFILE_URL} />
    </main>
  );
}
