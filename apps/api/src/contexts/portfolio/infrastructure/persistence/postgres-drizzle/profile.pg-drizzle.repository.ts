import { Inject, Injectable } from '@nestjs/common';
import { type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { type Profile, type ProfileRepository } from '@contexts/portfolio/domain';
import { classifyPostgresError, DATABASE_TOKENS } from '@kernels/infrastructure';
import * as schema from './schema';
import { ProfilePgDrizzleMapper } from './profile.pg-drizzle.mapper';

@Injectable()
export class ProfilePgDrizzleRepository implements ProfileRepository {
  constructor(
    @Inject(DATABASE_TOKENS.drizzleDatabase)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async upsert(profile: Profile): Promise<Profile> {
    const profileInsert = ProfilePgDrizzleMapper.toInsert(profile);
    let row: schema.ProfileRow;

    try {
      [row] = await this.db
        .insert(schema.profiles)
        .values(profileInsert)
        .onConflictDoUpdate({
          target: schema.profiles.id,
          set: {
            name: profileInsert.name,
            englishName: profileInsert.englishName,
            headline: profileInsert.headline,
            bio: profileInsert.bio,
            updatedAt: profileInsert.updatedAt,
          },
        })
        .returning();
    } catch (error: unknown) {
      const ErrorClass = classifyPostgresError(error);
      throw new ErrorClass({
        code: 'profile.upsert_failed',
        message: 'Profile upsert operation failed',
        details: { id: profileInsert.id },
        cause: error,
      });
    }

    return ProfilePgDrizzleMapper.toDomain(row);
  }
}
