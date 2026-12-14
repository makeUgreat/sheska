import { useQuery } from '@tanstack/react-query';
import { useHttpClient } from '@/shared/api';
import { getProfile } from './client';

const PROFILE_KEY = ['profile'];

export function useProfile() {
  const http = useHttpClient();
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () => getProfile(http),
  });
}
