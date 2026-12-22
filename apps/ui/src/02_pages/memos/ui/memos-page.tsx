import { MemoComposer } from '@/features/write-memo';
import { MemoList } from '@/widgets/memo-list';
import { useDocumentTitle } from '@/shared/lib';

export function MemosPage() {
  useDocumentTitle('Memos');

  return (
    <main className="min-h-screen bg-page-background px-4 pb-32 pt-16">
      <div className="mx-auto max-w-measure">
        <h1 className="mb-6 text-body-md font-semibold text-text-primary">Memos</h1>
        <MemoComposer />
        <MemoList />
      </div>
    </main>
  );
}
