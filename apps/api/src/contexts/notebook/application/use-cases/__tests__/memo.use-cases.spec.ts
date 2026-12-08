import { NotFoundError } from '@core/errors';
import { describe, expect, it, vi } from 'vitest';
import { Memo, type MemoRepository } from '@contexts/notebook/domain';
import { DeleteMemoUseCase } from '../delete-memo.use-case';
import { WriteMemoUseCase } from '../write-memo.use-case';

const STORED = Memo.restore({
  id: 'memo-1',
  body: '메모',
  createdAt: new Date('2026-12-09T00:00:00.000Z'),
});

function buildMemos(get: () => Promise<Memo> = () => Promise.resolve(STORED)) {
  return {
    get: vi.fn(get),
    insert: vi.fn((memo: Memo) => Promise.resolve(memo)),
    delete: vi.fn().mockResolvedValue(undefined),
  } satisfies MemoRepository;
}

describe('WriteMemoUseCase', () => {
  it('앞뒤 공백을 지운 본문으로 저장하고 저장한 메모를 준다', async () => {
    const memos = buildMemos();

    const result = await new WriteMemoUseCase(memos).execute({ body: '  오늘 할 일\n- 장보기 \n' });

    const inserted = memos.insert.mock.calls[0][0];
    expect(result).toEqual({
      memoId: inserted.id,
      body: '오늘 할 일\n- 장보기',
      createdAt: inserted.createdAt,
    });
  });

  it('빈 본문이면 저장하지 않고 memo.invalid_body를 던진다', async () => {
    const memos = buildMemos();

    await expect(new WriteMemoUseCase(memos).execute({ body: ' ' })).rejects.toMatchObject({ code: 'memo.invalid_body' });
    expect(memos.insert).not.toHaveBeenCalled();
  });
});

describe('DeleteMemoUseCase', () => {
  it('읽은 메모를 지운다', async () => {
    const memos = buildMemos();

    await new DeleteMemoUseCase(memos).execute({ memoId: 'memo-1' });

    expect(memos.get).toHaveBeenCalledWith({ id: 'memo-1' });
    expect(memos.delete).toHaveBeenCalledWith(STORED);
  });

  it('메모가 없으면 지우지 않고 memo.not_found를 던진다', async () => {
    const memos = buildMemos(() =>
      Promise.reject(new NotFoundError({ code: 'memo.not_found', message: 'Memo not found', details: { id: 'missing' } })),
    );

    await expect(new DeleteMemoUseCase(memos).execute({ memoId: 'missing' })).rejects.toMatchObject({ code: 'memo.not_found' });
    expect(memos.delete).not.toHaveBeenCalled();
  });
});
