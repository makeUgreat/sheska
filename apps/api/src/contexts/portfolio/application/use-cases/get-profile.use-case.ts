import { Inject, Injectable } from '@nestjs/common';
import { type ProfileQuery, type ProfileQueryView } from '@contexts/portfolio/application/ports';
import { PROFILE_QUERY } from '@contexts/portfolio/portfolio.di-tokens';

@Injectable()
export class GetProfileUseCase {
  constructor(
    @Inject(PROFILE_QUERY)
    private readonly profileQuery: ProfileQuery,
  ) {}

  async execute(): Promise<ProfileQueryView | null> {
    return this.profileQuery.find();
  }
}
