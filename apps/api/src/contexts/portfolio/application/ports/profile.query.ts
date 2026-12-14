export type ProfileQueryView = {
  readonly name: string;
  readonly englishName: string;
  readonly headline: string;
  readonly bio: string;
};

export interface ProfileQuery {
  /** 소유자가 아직 소개를 저장하지 않았으면 `null`이다. */
  find(): Promise<ProfileQueryView | null>;
}
