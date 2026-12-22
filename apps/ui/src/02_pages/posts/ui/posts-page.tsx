import { PostsArchive } from '@/widgets/posts-archive';
import { useDocumentTitle } from '@/shared/lib';

export function PostsPage() {
  useDocumentTitle('Posts');

  return (
    <main>
      <PostsArchive />
    </main>
  );
}
