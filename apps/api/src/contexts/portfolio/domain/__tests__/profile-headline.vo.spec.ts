import { InvariantViolationError } from '@core/errors';
import { describe, expect, it } from 'vitest';
import { ProfileHeadline } from '../profile-headline.vo';

describe('ProfileHeadline', () => {
  it.each(['a', '좋은 설계는 사람과 AI 모두에게 통한다.', 'a'.repeat(200)])('%#번 값은 헤드라인으로 쓸 수 있다', (value) => {
    expect(ProfileHeadline.of(value).unpack()).toBe(value);
  });

  it('앞뒤 공백을 지운다', () => {
    expect(ProfileHeadline.of('  \n값\n ').unpack()).toBe('값');
  });

  it.each(['', ' \n\t ', 'a'.repeat(201)])('%#번 값은 헤드라인으로 쓸 수 없다', (value) => {
    expect(() => ProfileHeadline.of(value)).toThrow(
      expect.objectContaining({
        constructor: InvariantViolationError,
        code: 'profile.invalid_headline',
      }),
    );
  });
});
