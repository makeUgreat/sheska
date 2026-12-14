import { InvariantViolationError } from '@core/errors';
import { describe, expect, it } from 'vitest';
import { ProfileEnglishName } from '../profile-english-name.vo';

describe('ProfileEnglishName', () => {
  it.each(['a', 'Gildong Hong', 'a'.repeat(50)])('%#번 값은 영어 이름으로 쓸 수 있다', (value) => {
    expect(ProfileEnglishName.of(value).unpack()).toBe(value);
  });

  it('앞뒤 공백을 지운다', () => {
    expect(ProfileEnglishName.of('  \n값\n ').unpack()).toBe('값');
  });

  it.each(['', ' \n\t ', 'a'.repeat(51)])('%#번 값은 영어 이름으로 쓸 수 없다', (value) => {
    expect(() => ProfileEnglishName.of(value)).toThrow(
      expect.objectContaining({
        constructor: InvariantViolationError,
        code: 'profile.invalid_english_name',
      }),
    );
  });
});
