import { Inject, Injectable } from '@nestjs/common';
import { type ProfileQueryView } from '@contexts/portfolio/application/ports';
import { Profile, ProfileBio, ProfileEnglishName, ProfileHeadline, ProfileName, type ProfileRepository } from '@contexts/portfolio/domain';
import { PROFILE_REPOSITORY } from '@contexts/portfolio/portfolio.di-tokens';

export interface WriteProfileCommand {
  readonly name: string;
  readonly englishName: string;
  readonly headline: string;
  readonly bio: string;
}

@Injectable()
export class WriteProfileUseCase {
  constructor(
    @Inject(PROFILE_REPOSITORY)
    private readonly profiles: ProfileRepository,
  ) {}

  async execute(command: WriteProfileCommand): Promise<ProfileQueryView> {
    const profile = Profile.create({
      name: ProfileName.of(command.name),
      englishName: ProfileEnglishName.of(command.englishName),
      headline: ProfileHeadline.of(command.headline),
      bio: ProfileBio.of(command.bio),
    });

    const saved = await this.profiles.upsert(profile);

    const props = saved.getProps();
    return {
      name: props.name.unpack(),
      englishName: props.englishName.unpack(),
      headline: props.headline.unpack(),
      bio: props.bio.unpack(),
    };
  }
}
