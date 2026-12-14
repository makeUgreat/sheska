import { describe, expect, it, vi } from 'vitest';
import { type Profile, type ProfileRepository } from '@contexts/portfolio/domain';
import { WriteProfileUseCase } from '../write-profile.use-case';

const COMMAND = {
  name: ' 홍길동 ',
  englishName: ' Gildong Hong ',
  headline: ' 한 줄 헤드라인 ',
  bio: '  첫 문단\n\n둘째 문단 \n',
};

function buildProfiles() {
  return {
    upsert: vi.fn((profile: Profile) => Promise.resolve(profile)),
  } satisfies ProfileRepository;
}

describe('WriteProfileUseCase', () => {
  it('앞뒤 공백을 지운 값으로 덮어쓰고 저장한 소개를 준다', async () => {
    const profiles = buildProfiles();

    const result = await new WriteProfileUseCase(profiles).execute(COMMAND);

    expect(profiles.upsert).toHaveBeenCalledOnce();
    expect(result).toEqual({
      name: '홍길동',
      englishName: 'Gildong Hong',
      headline: '한 줄 헤드라인',
      bio: '첫 문단\n\n둘째 문단',
    });
  });

  it.each([
    ['name', 'profile.invalid_name'],
    ['englishName', 'profile.invalid_english_name'],
    ['headline', 'profile.invalid_headline'],
    ['bio', 'profile.invalid_bio'],
  ] as const)('%s가 비면 저장하지 않고 %s를 던진다', async (field, code) => {
    const profiles = buildProfiles();

    await expect(new WriteProfileUseCase(profiles).execute({ ...COMMAND, [field]: ' ' })).rejects.toMatchObject({ code });
    expect(profiles.upsert).not.toHaveBeenCalled();
  });
});
