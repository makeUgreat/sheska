import { AggregateRoot } from '@kernels/domain';
import { ProfileBio } from './profile-bio.vo';
import { ProfileEnglishName } from './profile-english-name.vo';
import { ProfileHeadline } from './profile-headline.vo';
import { ProfileName } from './profile-name.vo';

export const OWNER_PROFILE_ID = 'owner';

interface ProfileProps {
  name: ProfileName;
  englishName: ProfileEnglishName;
  headline: ProfileHeadline;
  bio: ProfileBio;
}

export class Profile extends AggregateRoot<ProfileProps> {
  static create(params: ProfileCreateParams): Profile {
    const { name, englishName, headline, bio } = params;

    return new Profile({
      id: OWNER_PROFILE_ID,
      props: { name, englishName, headline, bio },
    });
  }

  static restore(params: ProfileRestoreParams): Profile {
    const { name, englishName, headline, bio, updatedAt } = params;

    return new Profile({
      id: OWNER_PROFILE_ID,
      props: {
        name: ProfileName.of(name),
        englishName: ProfileEnglishName.of(englishName),
        headline: ProfileHeadline.of(headline),
        bio: ProfileBio.of(bio),
      },
      updatedAt,
    });
  }

  public validate(): void {}
}

interface ProfileCreateParams {
  name: ProfileName;
  englishName: ProfileEnglishName;
  headline: ProfileHeadline;
  bio: ProfileBio;
}

interface ProfileRestoreParams {
  name: string;
  englishName: string;
  headline: string;
  bio: string;
  updatedAt: Date;
}
