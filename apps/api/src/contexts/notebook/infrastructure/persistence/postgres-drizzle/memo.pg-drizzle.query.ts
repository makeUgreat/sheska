import { Inject, Injectable } from '@nestjs/common';
import { desc, lt } from 'drizzle-orm';
import { type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { type MemoQuery, type MemoQueryPaginateOptions, type MemoQueryPaginateResult } from '@contexts/notebook/application/ports';
import { classifyPostgresError, DATABASE_TOKENS, sliceForCursor } from '@kernels/infrastructure';
import * as schema from './schema';

@Injectable()
export class MemoPgDrizzleQuery implements MemoQuery {
  constructor(
    @Inject(DATABASE_TOKENS.drizzleDatabase)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async paginate({ limit, cursor }: MemoQueryPaginateOptions): Promise<MemoQueryPaginateResult> {
    let rows: schema.MemoRow[];

    try {
      rows = await this.db
        .select()
        .from(schema.memos)
        .where(cursor === null ? undefined : lt(schema.memos.id, cursor.id))
        .orderBy(desc(schema.memos.id))
        .limit(limit + 1);
    } catch (error: unknown) {
      const ErrorClass = classifyPostgresError(error);
      throw new ErrorClass({
        code: 'memo.paginate_failed',
        message: 'Memo paginate operation failed',
        details: {},
        cause: error,
      });
    }

    const { data, nextCursor } = sliceForCursor(rows, limit, (row) => ({ id: row.id }));

    return {
      memos: data.map((row) => ({
        memoId: row.id,
        body: row.body,
        createdAt: row.createdAt,
      })),
      nextCursor,
    };
  }
}
