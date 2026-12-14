import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useHttpClient } from '@/shared/api';
import { getProfile, writeProfile } from './client';
import { type GetProfileResponse, type WriteProfileRequest } from './types';

const PROFILE_KEY = ['profile'];

export function useProfile() {
  const http = useHttpClient();
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () => getProfile(http),
  });
}

export function useWriteProfile() {
  const http = useHttpClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: WriteProfileRequest) => writeProfile(http, req),
    onSuccess: (profile) => {
      queryClient.setQueryData<GetProfileResponse>(PROFILE_KEY, { profile });
    },
  });
}
