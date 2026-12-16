import { Profile } from '@contexts/portfolio/domain';
import { type ProfileInsert, type ProfileRow } from './schema';

export class ProfilePgDrizzleMapper {
  static toDomain(this: void, row: ProfileRow): Profile {
    return Profile.restore({
      name: row.name,
      englishName: row.englishName,
      bio: row.bio,
      updatedAt: row.updatedAt,
    });
  }

  static toInsert(profile: Profile): ProfileInsert {
    const props = profile.getProps();

    return {
      id: profile.id,
      name: props.name.unpack(),
      englishName: props.englishName.unpack(),
      bio: props.bio.unpack(),
      updatedAt: profile.updatedAt,
    };
  }
}
