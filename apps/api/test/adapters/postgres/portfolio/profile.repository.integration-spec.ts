import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type TestingModule } from '@nestjs/testing';
import { type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DATABASE_TOKENS } from '@kernels/infrastructure';
import { type ProfileQuery } from '@contexts/portfolio/application/ports';
import { Profile, ProfileBio, ProfileEnglishName, ProfileHeadline, ProfileName, type ProfileRepository } from '@contexts/portfolio/domain';
import { PROFILE_QUERY, PROFILE_REPOSITORY } from '@contexts/portfolio/portfolio.di-tokens';
import * as schema from '@contexts/portfolio/infrastructure/persistence/postgres-drizzle/schema';
import { ProfilePgDrizzleQuery } from '@contexts/portfolio/infrastructure/persistence/postgres-drizzle/profile.pg-drizzle.query';
import { ProfilePgDrizzleRepository } from '@contexts/portfolio/infrastructure/persistence/postgres-drizzle/profile.pg-drizzle.repository';
import { setupPostgresTestingModule } from '../support/setup-postgres-testing-module';

const PROFILE = {
  name: '홍길동',
  englishName: 'Gildong Hong',
  headline: '한 줄 헤드라인',
  bio: '첫 문단\n\n둘째 문단',
};

function buildProfile(values: typeof PROFILE) {
  return Profile.create({
    name: ProfileName.of(values.name),
    englishName: ProfileEnglishName.of(values.englishName),
    headline: ProfileHeadline.of(values.headline),
    bio: ProfileBio.of(values.bio),
  });
}

describe('ProfilePgDrizzleRepository', () => {
  let testingModule: TestingModule;
  let profiles: ProfileRepository;
  let profileQuery: ProfileQuery;
  let db: NodePgDatabase<typeof schema>;

  beforeAll(async () => {
    testingModule = await setupPostgresTestingModule([
      { provide: PROFILE_REPOSITORY, useClass: ProfilePgDrizzleRepository },
      { provide: PROFILE_QUERY, useClass: ProfilePgDrizzleQuery },
    ]);
    profiles = testingModule.get<ProfileRepository>(PROFILE_REPOSITORY);
    profileQuery = testingModule.get<ProfileQuery>(PROFILE_QUERY);
    db = testingModule.get<NodePgDatabase<typeof schema>>(DATABASE_TOKENS.drizzleDatabase);
  });

  beforeEach(async () => {
    await db.delete(schema.profiles);
  });

  afterAll(async () => {
    await testingModule.close();
  });

  it('소개를 저장하지 않았으면 null을 읽는다', async () => {
    await expect(profileQuery.find()).resolves.toBeNull();
  });

  it('처음 저장한 소개를 읽는다', async () => {
    await profiles.upsert(buildProfile(PROFILE));

    await expect(profileQuery.find()).resolves.toEqual(PROFILE);
  });

  it('다시 저장하면 모든 필드를 덮어쓴다', async () => {
    const next = { name: '김철수', englishName: 'Cheolsu Kim', headline: '새 헤드라인', bio: '새 소개' };
    await profiles.upsert(buildProfile(PROFILE));

    const saved = await profiles.upsert(buildProfile(next));

    expect(saved.getProps().bio.unpack()).toBe('새 소개');
    await expect(profileQuery.find()).resolves.toEqual(next);
    await expect(db.select().from(schema.profiles)).resolves.toHaveLength(1);
  });
});
