import { Inject, Injectable } from '@nestjs/common';
import { type MemoQueryListItem } from '@contexts/notebook/application/ports';
import { Memo, MemoBody, type MemoRepository } from '@contexts/notebook/domain';
import { MEMO_REPOSITORY } from '@contexts/notebook/notebook.di-tokens';

export interface WriteMemoCommand {
  readonly body: string;
}

@Injectable()
export class WriteMemoUseCase {
  constructor(
    @Inject(MEMO_REPOSITORY)
    private readonly memos: MemoRepository,
  ) {}

  async execute(command: WriteMemoCommand): Promise<MemoQueryListItem> {
    const memo = Memo.create({ body: MemoBody.of(command.body) });

    const saved = await this.memos.insert(memo);

    return {
      memoId: saved.id,
      body: saved.getProps().body.unpack(),
      createdAt: saved.createdAt,
    };
  }
}
