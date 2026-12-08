import { Module, type DynamicModule } from '@nestjs/common';
import { MemoPgDrizzleRepository } from '@contexts/notebook/infrastructure/persistence/postgres-drizzle/memo.pg-drizzle.repository';
import { MEMO_REPOSITORY } from './notebook.di-tokens';

@Module({})
export class NotebookModule {
  static forRoot(): DynamicModule {
    return {
      module: NotebookModule,
      providers: [{ provide: MEMO_REPOSITORY, useClass: MemoPgDrizzleRepository }],
    };
  }
}
