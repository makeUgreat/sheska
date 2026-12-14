import { type PostSummary, type PostSummaryKind } from './post-summary.aggregate';

export type PostSummaryRepositoryFindCriteria = {
  readonly postId: string;
  readonly kind: PostSummaryKind;
};

export interface PostSummaryRepository {
  find(criteria: PostSummaryRepositoryFindCriteria): Promise<PostSummary | null>;
  upsert(summary: PostSummary): Promise<PostSummary>;
}
