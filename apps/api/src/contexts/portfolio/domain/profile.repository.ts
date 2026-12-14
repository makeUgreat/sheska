import { type Profile } from './profile.aggregate';

export interface ProfileRepository {
  /** 소개를 덮어쓴다. 이미 있으면 name, englishName, headline, bio, updatedAt을 모두 바꾼다. */
  upsert(profile: Profile): Promise<Profile>;
}
