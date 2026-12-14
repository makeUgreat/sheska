import { type ReactNode, useState } from 'react';
import { type Profile, useWriteProfile } from '@/entities/profile';
import { ACTION_BUTTON, Spinner } from '@/shared/ui';

const MAX_LENGTH = {
  name: 30,
  englishName: 50,
  headline: 200,
  bio: 10_000,
} as const;

const EMPTY: Profile = { name: '', englishName: '', headline: '', bio: '' };

const INPUT =
  'block w-full rounded-md border border-outline-variant/25 bg-page-background px-3.5 py-2.5 text-body-md leading-[1.7] text-text-primary caret-accent outline-none transition-colors focus:border-accent motion-reduce:transition-none';

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span className={`font-mono text-label-sm font-normal tabular-nums ${length > max ? 'text-caution' : 'text-text-muted'}`}>
      {length.toLocaleString('en-US')} / {max.toLocaleString('en-US')}
    </span>
  );
}

function Field({ label, aside, children }: { label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-[7px]">
      <span className="flex items-baseline justify-between gap-2.5 text-[13px] font-medium text-text-secondary">
        {label}
        {aside}
      </span>
      {children}
    </label>
  );
}

export function ProfileForm({ profile, onClose }: { profile: Profile | null; onClose: () => void }) {
  const writeProfile = useWriteProfile();
  const [values, setValues] = useState<Profile>(profile ?? EMPTY);
  const lengths = {
    name: values.name.trim().length,
    englishName: values.englishName.trim().length,
    headline: values.headline.trim().length,
    bio: values.bio.trim().length,
  };
  const filled = lengths.name > 0 && lengths.englishName > 0 && lengths.headline > 0 && lengths.bio > 0;
  const withinLimit = lengths.headline <= MAX_LENGTH.headline && lengths.bio <= MAX_LENGTH.bio;
  const canSave = filled && withinLimit && !writeProfile.isPending;

  function change(key: keyof Profile) {
    return (event: { target: { value: string } }) => setValues((current) => ({ ...current, [key]: event.target.value }));
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSave) return;

        writeProfile.mutate(values, { onSuccess: onClose });
      }}
      className="grid max-w-[46ch] gap-5"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="이름">
          <input
            autoFocus
            value={values.name}
            onChange={change('name')}
            maxLength={MAX_LENGTH.name}
            className={`${INPUT} h-[50px] text-[18px] font-medium`}
          />
        </Field>
        <Field label="영어 이름">
          <input
            value={values.englishName}
            onChange={change('englishName')}
            maxLength={MAX_LENGTH.englishName}
            className={`${INPUT} h-[50px] font-mono text-[15px]`}
          />
        </Field>
      </div>
      <Field label="헤드라인" aside={<Counter length={lengths.headline} max={MAX_LENGTH.headline} />}>
        <textarea
          value={values.headline}
          onChange={change('headline')}
          rows={3}
          className={`${INPUT} resize-y text-[18px] leading-[1.6]`}
        />
      </Field>
      <Field
        label="자기소개"
        aside={
          <span className="text-label-sm font-normal text-text-muted">
            <span className="font-mono">**굵게**</span> · 빈 줄로 문단 나눔
          </span>
        }
      >
        <textarea value={values.bio} onChange={change('bio')} rows={22} className={`${INPUT} resize-y leading-[1.8]`} />
      </Field>
      {writeProfile.isError && (
        <p role="alert" className="text-body-sm text-caution">
          소개를 저장하지 못했습니다. {writeProfile.error.message}
        </p>
      )}
      <div className="flex items-center justify-end gap-2.5">
        <span className="mr-auto">
          <Counter length={lengths.bio} max={MAX_LENGTH.bio} />
        </span>
        <button type="button" onClick={onClose} disabled={writeProfile.isPending} className={ACTION_BUTTON.outline}>
          Cancel
        </button>
        <button type="submit" disabled={!canSave} className={ACTION_BUTTON.accent}>
          {writeProfile.isPending && <Spinner />}
          Save
        </button>
      </div>
    </form>
  );
}
