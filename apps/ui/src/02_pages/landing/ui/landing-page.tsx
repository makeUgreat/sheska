import { LandingHero } from '@/widgets/landing-hero';
import { useDocumentTitle } from '@/shared/lib';

export function LandingPage() {
  useDocumentTitle();

  return (
    <main>
      <LandingHero articlesHref="/posts" aboutHref="/about" />
    </main>
  );
}
