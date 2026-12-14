import { type ApiResponse, type ProfileApi, type ProfileResponse } from '@sheska/contract';

export type Profile = ProfileResponse;
export type GetProfileResponse = ApiResponse<typeof ProfileApi.get>;
