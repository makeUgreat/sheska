import { describe, expect, it } from 'vitest';
import { Profile, ProfileBio, ProfileEnglishName, ProfileName, ProfileHeadline } from '@contexts/portfolio/domain';
import { ProfilePgDrizzleMapper } from '../profile.pg-drizzle.mapper';

describe('ProfilePgDrizzleMapper', () => {
  it('profile row를 Profile aggregate로 복원한다', () => {
    const row = {
      id: 'owner',
      name: '홍길동',
      englishName: 'Gildong Hong',
      headline: '한 줄 헤드라인',
      bio: '첫 문단\n\n둘째 문단',
      updatedAt: new Date('2026-12-14T00:00:00.000Z'),
    };

    const profile = ProfilePgDrizzleMapper.toDomain(row);

    expect(ProfilePgDrizzleMapper.toInsert(profile)).toEqual(row);
  });

  it('Profile aggregate를 소유자 id의 insert row로 변환한다', () => {
    const profile = Profile.create({
      name: ProfileName.of('홍길동'),
      englishName: ProfileEnglishName.of('Gildong Hong'),
      headline: ProfileHeadline.of('한 줄 헤드라인'),
      bio: ProfileBio.of('소개'),
    });

    expect(ProfilePgDrizzleMapper.toInsert(profile)).toEqual({
      id: 'owner',
      name: '홍길동',
      englishName: 'Gildong Hong',
      headline: '한 줄 헤드라인',
      bio: '소개',
      updatedAt: profile.updatedAt,
    });
  });
});
