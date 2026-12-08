import { type KeyboardEvent, useState } from 'react';
import { useWriteMemo } from '@/entities/memo';
import { ACTION_BUTTON, Spinner } from '@/shared/ui';

const MAX_LENGTH = 10_000;

function isApplePlatform() {
  return /Mac|iPhone|iPad/.test(navigator.platform);
}

export function MemoComposer() {
  const writeMemo = useWriteMemo();
  const [body, setBody] = useState('');
  const length = body.trim().length;
  const tooLong = length > MAX_LENGTH;
  const canSave = length > 0 && !tooLong && !writeMemo.isPending;

  function save() {
    if (!canSave) return;

    writeMemo.mutate(body, { onSuccess: () => setBody('') });
  }

  function saveOnShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      save();
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="rounded-md border border-outline-variant/25 px-4 pt-3.5 pb-3 transition-colors focus-within:border-accent"
    >
      <textarea
        aria-label="Memo"
        placeholder="Write a memo"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={saveOnShortcut}
        rows={3}
        className="block min-h-24 w-full resize-y bg-transparent text-body-md text-text-primary caret-accent outline-none placeholder:text-text-muted"
      />
      {writeMemo.isError && (
        <p role="alert" className="mt-2 text-body-sm text-caution">
          메모를 저장하지 못했습니다. {writeMemo.error.message}
        </p>
      )}
      <div className="mt-2.5 flex items-center justify-end gap-3.5 font-mono text-label-sm tracking-normal text-text-muted">
        <span className={`mr-auto tabular-nums ${tooLong ? 'text-caution' : ''}`}>
          {length.toLocaleString('en-US')} / {MAX_LENGTH.toLocaleString('en-US')}
        </span>
        <span aria-hidden="true">{isApplePlatform() ? '⌘ Enter' : 'Ctrl Enter'}</span>
        <button type="submit" disabled={!canSave} className={ACTION_BUTTON.accent}>
          {writeMemo.isPending && <Spinner />}
          Save
        </button>
      </div>
    </form>
  );
}
