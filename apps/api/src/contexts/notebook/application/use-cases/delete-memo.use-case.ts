import { Inject, Injectable } from '@nestjs/common';
import { type MemoRepository } from '@contexts/notebook/domain';
import { MEMO_REPOSITORY } from '@contexts/notebook/notebook.di-tokens';

export interface DeleteMemoCommand {
  readonly memoId: string;
}

@Injectable()
export class DeleteMemoUseCase {
  constructor(
    @Inject(MEMO_REPOSITORY)
    private readonly memos: MemoRepository,
  ) {}

  async execute(command: DeleteMemoCommand): Promise<void> {
    const memo = await this.memos.get({ id: command.memoId });
    await this.memos.delete(memo);
  }
}
