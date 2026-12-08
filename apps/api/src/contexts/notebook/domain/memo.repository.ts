import { type Memo } from './memo.aggregate';

export type MemoRepositoryGetCriteria = {
  readonly id: string;
};

export interface MemoRepository {
  get(criteria: MemoRepositoryGetCriteria): Promise<Memo>;
  insert(memo: Memo): Promise<Memo>;
  delete(memo: Memo): Promise<void>;
}
