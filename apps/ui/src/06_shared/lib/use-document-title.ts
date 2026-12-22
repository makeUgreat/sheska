import { useEffect } from 'react';
import { formatPageTitle } from './page-title';

export function useDocumentTitle(title?: string, options?: { skip?: boolean }) {
  const skip = options?.skip ?? false;

  useEffect(() => {
    if (skip) return;

    document.title = formatPageTitle(title);
  }, [title, skip]);
}
