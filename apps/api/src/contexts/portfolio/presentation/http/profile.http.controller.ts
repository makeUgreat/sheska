import { Body, Controller, Get, Put } from '@nestjs/common';
import { type ApiRequest, type ApiResponse, PERMISSION, ProfileApi } from '@sheska/contract';
import { ErrorCodes, Permission, Public, ZodValidationPipe } from '@kernels/presentation';
import { GetProfileUseCase } from '@contexts/portfolio/application/use-cases/get-profile.use-case';
import { WriteProfileUseCase } from '@contexts/portfolio/application/use-cases/write-profile.use-case';

@Controller()
export class ProfileHttpController {
  constructor(
    private readonly getProfileUseCase: GetProfileUseCase,
    private readonly writeProfileUseCase: WriteProfileUseCase,
  ) {}

  @Get(ProfileApi.get.path)
  @Public()
  @ErrorCodes(ProfileApi.get.errors)
  async get(): Promise<ApiResponse<typeof ProfileApi.get>> {
    const profile = await this.getProfileUseCase.execute();

    return ProfileApi.get.response.parse({ profile } satisfies ApiResponse<typeof ProfileApi.get>);
  }

  @Put(ProfileApi.write.path)
  @Permission(PERMISSION.PROFILE_MANAGE)
  @ErrorCodes(ProfileApi.write.errors)
  async write(
    @Body(new ZodValidationPipe(ProfileApi.write.request))
    body: ApiRequest<typeof ProfileApi.write>,
  ): Promise<ApiResponse<typeof ProfileApi.write>> {
    const profile = await this.writeProfileUseCase.execute(body);

    return ProfileApi.write.response.parse(profile satisfies ApiResponse<typeof ProfileApi.write>);
  }
}
