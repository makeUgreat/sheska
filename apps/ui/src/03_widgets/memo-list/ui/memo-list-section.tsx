import { type Ref } from 'react';
import { type Memo } from '@/entities/memo';
import { DeleteMemoButton } from '@/features/delete-memo';
import { formatDottedMonthDay, formatTime } from '@/shared/lib';
import { CopyButton, EmptyState, EndOfList, ErrorState } from '@/shared/ui';

export type MemoListState =
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'empty' }
  | { status: 'success'; memos: Memo[]; hasNextPage: boolean; sentinelRef: Ref<HTMLDivElement> };

export function MemoListSection({ state }: { state: MemoListState }) {
  switch (state.status) {
    case 'loading':
      return null;
    case 'error':
      return <ErrorState error={state.error} />;
    case 'empty':
      return <EmptyState variant="list" className="py-24" />;
    case 'success':
      return (
        <>
          <ol className="mt-10 border-t border-accent">
            {state.memos.map((memo) => (
              <MemoRow key={memo.memoId} memo={memo} />
            ))}
          </ol>
          <div ref={state.sentinelRef} className="h-px" aria-hidden="true" />
          {!state.hasNextPage && <EndOfList label="End of memos" className="mt-12" />}
        </>
      );
  }
}

function MemoRow({ memo }: { memo: Memo }) {
  return (
    <li className="border-b border-outline-variant/22 py-4.5">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <time
          dateTime={memo.createdAt}
          className="font-mono text-label-sm tracking-normal whitespace-nowrap tabular-nums text-text-secondary"
        >
          <span className="text-text-muted">{formatDottedMonthDay(memo.createdAt)}</span> {formatTime(memo.createdAt)}
        </time>
        <div className="-my-1.5 -mr-2 flex gap-0.5">
          <CopyButton variant="plain" value={memo.body} label="메모 복사" />
          <DeleteMemoButton memo={memo} />
        </div>
      </div>
      <p className="text-body-md whitespace-pre-wrap text-text-primary [overflow-wrap:anywhere]">{memo.body}</p>
    </li>
  );
}
