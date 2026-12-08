import { Module, type DynamicModule } from '@nestjs/common';
import { DeleteMemoUseCase } from '@contexts/notebook/application/use-cases/delete-memo.use-case';
import { ListMemosUseCase } from '@contexts/notebook/application/use-cases/list-memos.use-case';
import { WriteMemoUseCase } from '@contexts/notebook/application/use-cases/write-memo.use-case';
import { MemoPgDrizzleQuery } from '@contexts/notebook/infrastructure/persistence/postgres-drizzle/memo.pg-drizzle.query';
import { MemoPgDrizzleRepository } from '@contexts/notebook/infrastructure/persistence/postgres-drizzle/memo.pg-drizzle.repository';
import { MemoHttpController } from '@contexts/notebook/presentation/http/memo.http.controller';
import { MEMO_QUERY, MEMO_REPOSITORY } from './notebook.di-tokens';

@Module({})
export class NotebookModule {
  static forRoot(): DynamicModule {
    return {
      module: NotebookModule,
      controllers: [MemoHttpController],
      providers: [
        { provide: MEMO_REPOSITORY, useClass: MemoPgDrizzleRepository },
        { provide: MEMO_QUERY, useClass: MemoPgDrizzleQuery },
        WriteMemoUseCase,
        ListMemosUseCase,
        DeleteMemoUseCase,
      ],
    };
  }
}
