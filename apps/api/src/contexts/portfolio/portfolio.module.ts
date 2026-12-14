import { Module, type DynamicModule } from '@nestjs/common';
import { GetProfileUseCase } from '@contexts/portfolio/application/use-cases/get-profile.use-case';
import { WriteProfileUseCase } from '@contexts/portfolio/application/use-cases/write-profile.use-case';
import { ProfilePgDrizzleQuery } from '@contexts/portfolio/infrastructure/persistence/postgres-drizzle/profile.pg-drizzle.query';
import { ProfilePgDrizzleRepository } from '@contexts/portfolio/infrastructure/persistence/postgres-drizzle/profile.pg-drizzle.repository';
import { ProfileHttpController } from '@contexts/portfolio/presentation/http/profile.http.controller';
import { PROFILE_QUERY, PROFILE_REPOSITORY } from './portfolio.di-tokens';

@Module({})
export class PortfolioModule {
  static forRoot(): DynamicModule {
    return {
      module: PortfolioModule,
      controllers: [ProfileHttpController],
      providers: [
        { provide: PROFILE_REPOSITORY, useClass: ProfilePgDrizzleRepository },
        { provide: PROFILE_QUERY, useClass: ProfilePgDrizzleQuery },
        GetProfileUseCase,
        WriteProfileUseCase,
      ],
    };
  }
}
