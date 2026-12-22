export const SITE_NAME = 'HASH';

export function formatPageTitle(title?: string): string {
  const trimmed = title?.trim();
  if (!trimmed) return SITE_NAME;

  return `${trimmed} | ${SITE_NAME}`;
}
