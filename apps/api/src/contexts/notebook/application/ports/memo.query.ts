export type MemoQueryCursor = {
  readonly id: string;
};

export type MemoQueryPaginateOptions = {
  readonly limit: number;
  readonly cursor: MemoQueryCursor | null;
};

export type MemoQueryListItem = {
  readonly memoId: string;
  readonly body: string;
  readonly createdAt: Date;
};

export type MemoQueryPaginateResult = {
  readonly memos: ReadonlyArray<MemoQueryListItem>;
  readonly nextCursor: MemoQueryCursor | null;
};

export interface MemoQuery {
  /** 최신순으로 읽는다. */
  paginate(options: MemoQueryPaginateOptions): Promise<MemoQueryPaginateResult>;
}
