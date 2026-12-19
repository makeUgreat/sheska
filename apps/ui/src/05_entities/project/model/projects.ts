import homeClusterPreview from '../assets/home-cluster.webp';
import nocapPreview from '../assets/nocap.webp';
import sheskaPreview from '../assets/sheska.webp';
import siruPreview from '../assets/siru.webp';
import npmLogo from '../assets/logos/npm.svg';
import homeClusterLogo from '../assets/logos/home-cluster.svg';
import sheskaLogo from '../assets/logos/sheska.svg';
import siruLogo from '../assets/logos/siru.svg';
import { PROJECT_CATALOG, type ProjectCatalogEntry, type ProjectLink } from './project-catalog';

export type { ProjectLink };

export interface Project extends ProjectCatalogEntry {
  logo: { src: string; alt: string; dimBrightness: number };
  preview: string;
  previewStyle: 'window' | 'diagram';
}

type ProjectVisual = Pick<Project, 'logo' | 'preview' | 'previewStyle'>;

const PROJECT_VISUALS: Record<string, ProjectVisual> = {
  sheska: {
    logo: { src: sheskaLogo, alt: '', dimBrightness: 0.86 },
    preview: sheskaPreview,
    previewStyle: 'diagram',
  },
  siru: {
    logo: { src: siruLogo, alt: '', dimBrightness: 1.14 },
    preview: siruPreview,
    previewStyle: 'window',
  },
  nocap: {
    logo: { src: npmLogo, alt: 'npm 패키지', dimBrightness: 2.65 },
    preview: nocapPreview,
    previewStyle: 'window',
  },
  'home-cluster': {
    logo: { src: homeClusterLogo, alt: '', dimBrightness: 1.1 },
    preview: homeClusterPreview,
    previewStyle: 'diagram',
  },
};

export const PROJECTS: readonly Project[] = PROJECT_CATALOG.map((entry) => ({
  ...entry,
  ...PROJECT_VISUALS[entry.slug],
}));

export function findProject(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}
