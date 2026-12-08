import { describe, expect, it } from 'vitest';
import { Memo, MemoBody } from '@contexts/notebook/domain';
import { MemoPgDrizzleMapper } from '../memo.pg-drizzle.mapper';

describe('MemoPgDrizzleMapper', () => {
  it('memo row를 Memo aggregate로 복원한다', () => {
    const row = {
      id: 'memo-1',
      body: '오늘 할 일\n- 장보기',
      createdAt: new Date('2026-12-09T00:00:00.000Z'),
    };

    const memo = MemoPgDrizzleMapper.toDomain(row);

    expect(MemoPgDrizzleMapper.toInsert(memo)).toEqual(row);
  });

  it('Memo aggregate를 insert row로 변환한다', () => {
    const memo = Memo.create({ body: MemoBody.of('메모') });

    expect(MemoPgDrizzleMapper.toInsert(memo)).toEqual({
      id: memo.id,
      body: '메모',
      createdAt: memo.createdAt,
    });
  });
});
