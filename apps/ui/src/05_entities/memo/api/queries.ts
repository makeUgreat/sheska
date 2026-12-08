import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useHttpClient } from '@/shared/api';
import { deleteMemo, listMemos, writeMemo } from './client';

const MEMOS_KEY = ['memos'];

export function useInfiniteMemos() {
  const http = useHttpClient();
  return useInfiniteQuery({
    queryKey: MEMOS_KEY,
    queryFn: ({ pageParam }) => listMemos(http, { cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useWriteMemo() {
  const http = useHttpClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => writeMemo(http, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MEMOS_KEY });
    },
  });
}

export function useDeleteMemo() {
  const http = useHttpClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteMemo(http, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MEMOS_KEY });
    },
  });
}
