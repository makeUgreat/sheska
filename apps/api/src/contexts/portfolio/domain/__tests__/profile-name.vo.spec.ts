import { InvariantViolationError } from '@core/errors';
import { describe, expect, it } from 'vitest';
import { ProfileName } from '../profile-name.vo';

describe('ProfileName', () => {
  it.each(['a', '홍길동', 'a'.repeat(30)])('%#번 값은 이름으로 쓸 수 있다', (value) => {
    expect(ProfileName.of(value).unpack()).toBe(value);
  });

  it('앞뒤 공백을 지운다', () => {
    expect(ProfileName.of('  \n값\n ').unpack()).toBe('값');
  });

  it.each(['', ' \n\t ', 'a'.repeat(31)])('%#번 값은 이름으로 쓸 수 없다', (value) => {
    expect(() => ProfileName.of(value)).toThrow(
      expect.objectContaining({
        constructor: InvariantViolationError,
        code: 'profile.invalid_name',
      }),
    );
  });
});
