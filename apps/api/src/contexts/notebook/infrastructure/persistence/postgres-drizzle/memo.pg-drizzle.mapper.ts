import { Memo } from '@contexts/notebook/domain';
import { type MemoInsert, type MemoRow } from './schema';

export class MemoPgDrizzleMapper {
  static toDomain(this: void, row: MemoRow): Memo {
    return Memo.restore({
      id: row.id,
      body: row.body,
      createdAt: row.createdAt,
    });
  }

  static toInsert(memo: Memo): MemoInsert {
    const props = memo.getProps();

    return {
      id: memo.id,
      body: props.body.unpack(),
      createdAt: memo.createdAt,
    };
  }
}
