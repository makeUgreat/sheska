import { InvariantViolationError } from '@core/errors';
import { describe, expect, it } from 'vitest';
import { ProfileBio } from '../profile-bio.vo';

describe('ProfileBio', () => {
  it.each(['a', '첫 문단\n\n**강조**가 든 둘째 문단', 'a'.repeat(10_000)])('%#번 값은 자기소개로 쓸 수 있다', (value) => {
    expect(ProfileBio.of(value).unpack()).toBe(value);
  });

  it('앞뒤 공백을 지운다', () => {
    expect(ProfileBio.of('  \n값\n ').unpack()).toBe('값');
  });

  it.each(['', ' \n\t ', 'a'.repeat(10_001)])('%#번 값은 자기소개로 쓸 수 없다', (value) => {
    expect(() => ProfileBio.of(value)).toThrow(
      expect.objectContaining({
        constructor: InvariantViolationError,
        code: 'profile.invalid_bio',
      }),
    );
  });
});
