import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { NotFoundError } from '@core/errors';
import { type Memo, type MemoRepository, type MemoRepositoryGetCriteria } from '@contexts/notebook/domain';
import { classifyPostgresError, DATABASE_TOKENS } from '@kernels/infrastructure';
import * as schema from './schema';
import { MemoPgDrizzleMapper } from './memo.pg-drizzle.mapper';

@Injectable()
export class MemoPgDrizzleRepository implements MemoRepository {
  constructor(
    @Inject(DATABASE_TOKENS.drizzleDatabase)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async get(criteria: MemoRepositoryGetCriteria): Promise<Memo> {
    let row: schema.MemoRow | undefined;

    try {
      [row] = await this.db.select().from(schema.memos).where(eq(schema.memos.id, criteria.id)).limit(1);
    } catch (error: unknown) {
      const ErrorClass = classifyPostgresError(error);
      throw new ErrorClass({
        code: 'memo.get_failed',
        message: 'Memo get operation failed',
        details: { id: criteria.id },
        cause: error,
      });
    }

    if (row === undefined) throw notFound(criteria.id);
    return MemoPgDrizzleMapper.toDomain(row);
  }

  async insert(memo: Memo): Promise<Memo> {
    const memoInsert = MemoPgDrizzleMapper.toInsert(memo);
    let row: schema.MemoRow;

    try {
      [row] = await this.db.insert(schema.memos).values(memoInsert).returning();
    } catch (error: unknown) {
      const ErrorClass = classifyPostgresError(error);
      throw new ErrorClass({
        code: 'memo.insert_failed',
        message: 'Memo insert operation failed',
        details: { id: memoInsert.id },
        cause: error,
      });
    }

    return MemoPgDrizzleMapper.toDomain(row);
  }

  async delete(memo: Memo): Promise<void> {
    let row: { id: string } | undefined;

    try {
      [row] = await this.db.delete(schema.memos).where(eq(schema.memos.id, memo.id)).returning({ id: schema.memos.id });
    } catch (error: unknown) {
      const ErrorClass = classifyPostgresError(error);
      throw new ErrorClass({
        code: 'memo.delete_failed',
        message: 'Memo delete operation failed',
        details: { id: memo.id },
        cause: error,
      });
    }

    if (row === undefined) throw notFound(memo.id);
  }
}

function notFound(id: string): NotFoundError {
  return new NotFoundError({
    code: 'memo.not_found',
    message: 'Memo not found',
    details: { id },
  });
}
