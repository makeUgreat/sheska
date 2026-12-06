import { type SourceRow } from '@contexts/library/infrastructure/persistence/postgres-drizzle/schema';
import { sourceContentByteSize } from '../../../../support/domains/fixtures/source.fixture';

const persistedAt = new Date('2026-01-01T00:00:00.000Z');

export function buildSourceRow(params: Partial<SourceRow> = {}): SourceRow {
  const body = params.body ?? '# Source note';
  const externalSourceId = params.externalSourceId ?? 'Notes/source.md';

  return {
    id: params.id ?? 'source-1',
    externalSourceId,
    body,
    frontmatter: params.frontmatter ?? {},
    series: params.series ?? null,
    seriesOrder: params.seriesOrder ?? null,
    project: params.project ?? null,
    title: params.title ?? externalSourceId,
    subtitle: params.subtitle ?? null,
    fingerprint: params.fingerprint ?? 'fingerprint-1',
    sizeBytes: params.sizeBytes ?? sourceContentByteSize(body),
    titleSearchVector: params.titleSearchVector ?? '',
    bodySearchVector: params.bodySearchVector ?? '',
    createdAt: params.createdAt ?? persistedAt,
    updatedAt: params.updatedAt ?? persistedAt,
  };
}
