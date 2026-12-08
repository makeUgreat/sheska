import { Inject, Injectable } from '@nestjs/common';
import { type MemoQuery, type MemoQueryPaginateOptions, type MemoQueryPaginateResult } from '@contexts/notebook/application/ports';
import { MEMO_QUERY } from '@contexts/notebook/notebook.di-tokens';

@Injectable()
export class ListMemosUseCase {
  constructor(
    @Inject(MEMO_QUERY)
    private readonly memoQuery: MemoQuery,
  ) {}

  async execute(command: MemoQueryPaginateOptions): Promise<MemoQueryPaginateResult> {
    return this.memoQuery.paginate(command);
  }
}
