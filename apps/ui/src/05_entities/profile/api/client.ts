import { ProfileApi } from '@sheska/contract';
import { type HttpClientType as HttpClient } from '@/shared/api';
import { type GetProfileResponse } from './types';

export function getProfile(http: HttpClient): Promise<GetProfileResponse> {
  return http.get(ProfileApi.get.path, ProfileApi.get.response);
}
