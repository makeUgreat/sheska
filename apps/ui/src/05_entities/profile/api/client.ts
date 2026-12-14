import { ProfileApi } from '@sheska/contract';
import { type HttpClientType as HttpClient } from '@/shared/api';
import { type GetProfileResponse, type Profile, type WriteProfileRequest } from './types';

export function getProfile(http: HttpClient): Promise<GetProfileResponse> {
  return http.get(ProfileApi.get.path, ProfileApi.get.response);
}

export function writeProfile(http: HttpClient, req: WriteProfileRequest): Promise<Profile> {
  return http.put(ProfileApi.write.path, req, ProfileApi.write.response);
}
