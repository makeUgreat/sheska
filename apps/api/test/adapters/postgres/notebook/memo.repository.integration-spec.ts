import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type TestingModule } from '@nestjs/testing';
import { type MemoQuery } from '@contexts/notebook/application/ports';
import { Memo, MemoBody, type MemoRepository } from '@contexts/notebook/domain';
import { MEMO_QUERY, MEMO_REPOSITORY } from '@contexts/notebook/notebook.di-tokens';
import { MemoPgDrizzleQuery } from '@contexts/notebook/infrastructure/persistence/postgres-drizzle/memo.pg-drizzle.query';
import { MemoPgDrizzleRepository } from '@contexts/notebook/infrastructure/persistence/postgres-drizzle/memo.pg-drizzle.repository';
import { setupPostgresTestingModule } from '../support/setup-postgres-testing-module';

function buildMemo(body = '메모') {
  return Memo.create({ body: MemoBody.of(body) });
}

describe('MemoPgDrizzleRepository', () => {
  let testingModule: TestingModule;
  let memos: MemoRepository;
  let memoQuery: MemoQuery;

  beforeAll(async () => {
    testingModule = await setupPostgresTestingModule([
      { provide: MEMO_REPOSITORY, useClass: MemoPgDrizzleRepository },
      { provide: MEMO_QUERY, useClass: MemoPgDrizzleQuery },
    ]);
    memos = testingModule.get<MemoRepository>(MEMO_REPOSITORY);
    memoQuery = testingModule.get<MemoQuery>(MEMO_QUERY);
  });

  afterAll(async () => {
    await testingModule.close();
  });

  it('저장한 메모를 id로 읽는다', async () => {
    const memo = buildMemo('오늘 할 일\n- 장보기');
    await memos.insert(memo);

    const stored = await memos.get({ id: memo.id });

    expect(stored.getProps().body.unpack()).toBe('오늘 할 일\n- 장보기');
    expect(stored.createdAt).toEqual(memo.createdAt);
  });

  it('없는 메모를 읽으면 not_found 오류를 던진다', async () => {
    await expect(memos.get({ id: buildMemo().id })).rejects.toMatchObject({
      kind: 'not_found',
      code: 'memo.not_found',
    });
  });

  it('지운 메모는 읽을 수 없다', async () => {
    const memo = buildMemo();
    await memos.insert(memo);

    await memos.delete(memo);

    await expect(memos.get({ id: memo.id })).rejects.toMatchObject({
      kind: 'not_found',
      code: 'memo.not_found',
    });
  });

  it('이미 지운 메모를 다시 지우면 not_found 오류를 던진다', async () => {
    const memo = buildMemo();
    await memos.insert(memo);
    await memos.delete(memo);

    await expect(memos.delete(memo)).rejects.toMatchObject({
      kind: 'not_found',
      code: 'memo.not_found',
    });
  });

  describe('MemoPgDrizzleQuery', () => {
    it('cursor보다 먼저 쓴 메모를 최신순으로 limit개 주고 다음 cursor를 준다', async () => {
      const first = buildMemo('첫째');
      await memos.insert(first);
      const second = buildMemo('둘째');
      await memos.insert(second);
      const third = buildMemo('셋째');
      await memos.insert(third);

      const page = await memoQuery.paginate({ cursor: { id: third.id }, limit: 1 });

      expect(page).toEqual({
        memos: [{ memoId: second.id, body: '둘째', createdAt: second.createdAt }],
        nextCursor: { id: second.id },
      });
    });

    it('남은 메모가 limit보다 적으면 다음 cursor가 null이다', async () => {
      const older = buildMemo('먼저');
      await memos.insert(older);
      const newer = buildMemo('나중');
      await memos.insert(newer);

      const page = await memoQuery.paginate({ cursor: { id: newer.id }, limit: 100 });

      expect(page.memos[0]).toEqual({ memoId: older.id, body: '먼저', createdAt: older.createdAt });
      expect(page.memos.map((memo) => memo.memoId)).not.toContain(newer.id);
      expect(page.nextCursor).toBeNull();
    });
  });
});
