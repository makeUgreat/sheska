import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type TestingModule } from '@nestjs/testing';
import { Memo, MemoBody, type MemoRepository } from '@contexts/notebook/domain';
import { MEMO_REPOSITORY } from '@contexts/notebook/notebook.di-tokens';
import { MemoPgDrizzleRepository } from '@contexts/notebook/infrastructure/persistence/postgres-drizzle/memo.pg-drizzle.repository';
import { setupPostgresTestingModule } from '../support/setup-postgres-testing-module';

function buildMemo(body = '메모') {
  return Memo.create({ body: MemoBody.of(body) });
}

describe('MemoPgDrizzleRepository', () => {
  let testingModule: TestingModule;
  let memos: MemoRepository;

  beforeAll(async () => {
    testingModule = await setupPostgresTestingModule([{ provide: MEMO_REPOSITORY, useClass: MemoPgDrizzleRepository }]);
    memos = testingModule.get<MemoRepository>(MEMO_REPOSITORY);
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
});
