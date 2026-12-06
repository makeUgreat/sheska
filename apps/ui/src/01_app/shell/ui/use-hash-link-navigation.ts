import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

function hashOf(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  if (!(event.target instanceof Element)) return null;

  const link = event.target.closest('a');
  if (!link || link.target || link.hasAttribute('download')) return null;

  const href = link.getAttribute('href') ?? '';
  return href.startsWith('#') && href.length > 1 ? href : null;
}

export function useHashLinkNavigation() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  useEffect(() => {
    const navigateHash = (event: MouseEvent) => {
      const hash = hashOf(event);
      if (!hash) return;

      event.preventDefault();
      void navigate({ pathname, search, hash });
    };
    document.addEventListener('click', navigateHash);

    return () => document.removeEventListener('click', navigateHash);
  }, [navigate, pathname, search]);
}
