import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type Memo, useDeleteMemo } from '@/entities/memo';
import { ACTION_BUTTON, Spinner } from '@/shared/ui';

const CARD =
  'w-[min(400px,calc(100vw-32px))] rounded-[10px] border border-outline-variant/15 bg-page-background p-5.5 shadow-[0_8px_28px_rgb(16_19_25/0.1),0_1px_2px_rgb(16_19_25/0.06)]';

export function DeleteMemoButton({ memo }: { memo: Memo }) {
  const [asking, setAsking] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label="메모 지우기"
        title="메모 지우기"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <svg
          aria-hidden="true"
          className="size-4"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.5 4h11M6.5 4V2.75h3V4M4 4l.6 9.25h6.8L12 4M6.75 6.75v4M9.25 6.75v4" />
        </svg>
      </button>
      {asking && <DeleteMemoDialog memo={memo} onClose={() => setAsking(false)} />}
    </>
  );
}

function DeleteMemoDialog({ memo, onClose }: { memo: Memo; onClose: () => void }) {
  const deleteMemo = useDeleteMemo();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const questionId = useId();

  useLayoutEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function close() {
    if (deleteMemo.isPending) return;

    dialogRef.current?.close();
  }

  function remove() {
    deleteMemo.mutate(memo.memoId, { onSuccess: () => dialogRef.current?.close() });
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={questionId}
      onClose={onClose}
      onCancel={(event) => {
        if (deleteMemo.isPending) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto overflow-visible border-0 bg-transparent p-0 backdrop:bg-page-background/82"
    >
      <div className={CARD}>
        <h2 id={questionId} className="text-body-md font-semibold text-text-primary">
          이 메모를 지울까요?
        </h2>
        <blockquote className="mt-3 line-clamp-3 border-l-2 border-plate-line pl-3 text-body-sm whitespace-pre-wrap text-text-secondary">
          {memo.body}
        </blockquote>
        {deleteMemo.isError ? (
          <p role="alert" className="mt-3 text-body-sm text-caution">
            메모를 지우지 못했습니다. {deleteMemo.error.message}
          </p>
        ) : (
          <p className="mt-3 text-body-sm text-text-muted">지운 메모는 되돌릴 수 없습니다.</p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" autoFocus onClick={close} disabled={deleteMemo.isPending} className={ACTION_BUTTON.outline}>
            그만두기
          </button>
          <button type="button" onClick={remove} disabled={deleteMemo.isPending} className={ACTION_BUTTON.accent}>
            {deleteMemo.isPending && <Spinner />}
            {deleteMemo.isPending ? '지우는 중...' : deleteMemo.isError ? '다시 시도' : '삭제'}
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
