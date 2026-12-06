import homeClusterPreview from '../assets/home-cluster.webp';
import nocapPreview from '../assets/nocap.webp';
import sheskaPreview from '../assets/sheska.webp';
import siruPreview from '../assets/siru.webp';
import npmLogo from '../assets/logos/npm.svg';
import homeClusterLogo from '../assets/logos/home-cluster.svg';
import sheskaLogo from '../assets/logos/sheska.svg';
import siruLogo from '../assets/logos/siru.svg';

export interface ProjectLink {
  kind: 'site' | 'npm' | 'github';
  href: string;
}

export interface Project {
  slug: string;
  name: string;
  logo: { src: string; alt: string; dimBrightness: number };
  category: string;
  tagline: string;
  description: string;
  preview: string;
  previewStyle: 'window' | 'diagram';
  links: readonly ProjectLink[];
}

export const PROJECTS: readonly Project[] = [
  {
    slug: 'sheska',
    name: 'Sheska',
    logo: { src: sheskaLogo, alt: '', dimBrightness: 0.86 },
    category: 'Blog',
    tagline: '개인 블로그 및 Sandbox',
    description:
      '옵시디언 노트를 동기화해 웹으로 발행하는 읽기 전용 개인 블로그입니다.\n키워드 검색과 임베딩 기반 의미 검색을 함께 구성했고 게시글 요약의 품질을 검증하는 LLM 평가 파이프라인을 적용해 실험 환경으로도 활용하고 있습니다.',
    preview: sheskaPreview,
    previewStyle: 'diagram',
    links: [
      { kind: 'site', href: 'https://hash.meogle.co.kr' },
      { kind: 'github', href: 'https://github.com/makeUgreat/sheska' },
    ],
  },
  {
    slug: 'siru',
    name: 'Siru',
    logo: { src: siruLogo, alt: '', dimBrightness: 1.14 },
    category: 'ERP',
    tagline: '유통 판매,재고관리 시스템',
    description:
      '실제 유통 현장의 판매와 재고 흐름에 맞춰 개발한 ERP 시스템입니다.\n품목, 거래처, 창고, 재고, 판매 도메인을 분리해 데스크톱 환경에서 바로 사용할 수 있게 구성했으며 현재 현장에서 실제로 사용하면서 기능을 계속 개선하고 있습니다.',
    preview: siruPreview,
    previewStyle: 'window',
    links: [{ kind: 'site', href: 'https://siru-demo.hyunjin.kr' }],
  },
  {
    slug: 'nocap',
    name: 'Nocap',
    logo: { src: npmLogo, alt: 'npm 패키지', dimBrightness: 2.65 },
    category: 'npm',
    tagline: '명세 구현 추적 정적 검사 CLI',
    description:
      '명세 문서와 테스트 코드를 식별 태그로 연결해 구현 누락을 탐지하는 정적 검사 도구입니다.\n테스트를 실행하지 않고도 미구현 명세나 잘못된 태그를 바로 찾아내며 AI Agent가 작업 결과를 빠르게 검증할 수 있도록 Sheska와 Siru의 개발 과정에 도입해 사용하고 있습니다.',
    preview: nocapPreview,
    previewStyle: 'window',
    links: [
      { kind: 'npm', href: 'https://www.npmjs.com/package/@makehash/nocap' },
      { kind: 'github', href: 'https://github.com/makeUgreat/nocap' },
    ],
  },
  {
    slug: 'home-cluster',
    name: 'Home Cluster',
    logo: { src: homeClusterLogo, alt: '', dimBrightness: 1.1 },
    category: 'Infra',
    tagline: 'k3s 홈서버 클러스터',
    description:
      'N97, N100, N150 미니 PC 3대를 k3s로 묶어 운영하는 홈서버입니다.\nSheska와 Siru가 배포되어 있으며 새로운 기술과 인프라 구성을 실험하는 공간으로 활용하고 있습니다.',
    preview: homeClusterPreview,
    previewStyle: 'diagram',
    links: [],
  },
];

export function findProject(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}
