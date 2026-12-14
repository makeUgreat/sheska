import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { type ProfileQuery, type ProfileQueryView } from '@contexts/portfolio/application/ports';
import { OWNER_PROFILE_ID } from '@contexts/portfolio/domain';
import { classifyPostgresError, DATABASE_TOKENS } from '@kernels/infrastructure';
import * as schema from './schema';

@Injectable()
export class ProfilePgDrizzleQuery implements ProfileQuery {
  constructor(
    @Inject(DATABASE_TOKENS.drizzleDatabase)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async find(): Promise<ProfileQueryView | null> {
    let row: ProfileQueryView | undefined;

    try {
      [row] = await this.db
        .select({
          name: schema.profiles.name,
          englishName: schema.profiles.englishName,
          headline: schema.profiles.headline,
          bio: schema.profiles.bio,
        })
        .from(schema.profiles)
        .where(eq(schema.profiles.id, OWNER_PROFILE_ID))
        .limit(1);
    } catch (error: unknown) {
      const ErrorClass = classifyPostgresError(error);
      throw new ErrorClass({
        code: 'profile.find_failed',
        message: 'Profile find operation failed',
        details: {},
        cause: error,
      });
    }

    return row ?? null;
  }
}
