import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDocumentTitle } from './use-document-title';

function TitleHarness({ title, skip }: { title?: string; skip?: boolean }) {
  useDocumentTitle(title, { skip });

  return null;
}

describe('useDocumentTitle', () => {
  beforeEach(() => {
    document.title = 'Initial';
  });

  it('제목이 없으면 사이트 이름만 설정한다', () => {
    render(<TitleHarness />);

    expect(document.title).toBe('HASH');
  });

  it('제목이 있으면 사이트 이름과 함께 설정한다', () => {
    render(<TitleHarness title="Posts" />);

    expect(document.title).toBe('Posts | HASH');
  });

  it('제목이 바뀌면 document.title도 갱신한다', () => {
    const { rerender } = render(<TitleHarness title="Not Found" />);
    expect(document.title).toBe('Not Found | HASH');

    rerender(<TitleHarness />);
    expect(document.title).toBe('HASH');
  });

  it('skip이 참이면 기존 document.title을 유지하다가 거짓이 되면 갱신한다', () => {
    const { rerender } = render(<TitleHarness title="글 제목" skip />);
    expect(document.title).toBe('Initial');

    rerender(<TitleHarness title="글 제목" skip={false} />);
    expect(document.title).toBe('글 제목 | HASH');
  });
});
