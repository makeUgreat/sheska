import { InvariantViolationError } from '@core/errors';
import { describe, expect, it } from 'vitest';
import { MemoBody } from '../memo-body.vo';

describe('MemoBody', () => {
  it.each(['a', '오늘 할 일\n- 장보기', 'a'.repeat(10_000)])('%#번 값은 본문으로 쓸 수 있다', (value) => {
    expect(MemoBody.of(value).unpack()).toBe(value);
  });

  it('앞뒤 공백을 지운다', () => {
    expect(MemoBody.of('  \n메모\n ').unpack()).toBe('메모');
  });

  it.each(['', ' \n\t ', 'a'.repeat(10_001)])('%#번 값은 본문으로 쓸 수 없다', (value) => {
    expect(() => MemoBody.of(value)).toThrow(
      expect.objectContaining({
        constructor: InvariantViolationError,
        code: 'memo.invalid_body',
      }),
    );
  });
});
