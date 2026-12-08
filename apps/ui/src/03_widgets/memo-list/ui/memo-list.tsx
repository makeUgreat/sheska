import { type Ref } from 'react';
import { type Memo, useInfiniteMemos } from '@/entities/memo';
import { useInfiniteScroll } from '@/shared/lib';
import { MemoListSection, type MemoListState } from './memo-list-section';

function getMemoListState({
  isLoading,
  error,
  memos,
  hasNextPage,
  sentinelRef,
}: {
  isLoading: boolean;
  error: Error | null;
  memos: Memo[];
  hasNextPage: boolean;
  sentinelRef: Ref<HTMLDivElement>;
}): MemoListState {
  if (isLoading) return { status: 'loading' };
  if (error) return { status: 'error', error };
  if (memos.length === 0) return { status: 'empty' };

  return { status: 'success', memos, hasNextPage, sentinelRef };
}

export function MemoList() {
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteMemos();
  const sentinelRef = useInfiniteScroll({ enabled: true, hasNextPage, isFetchingNextPage, fetchNextPage });
  const memos = data?.pages.flatMap((page) => page.memos) ?? [];
  const state = getMemoListState({ isLoading, error, memos, hasNextPage, sentinelRef });

  return <MemoListSection state={state} />;
}
