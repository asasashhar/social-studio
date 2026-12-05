import { queryOptions } from '@tanstack/react-query';
import { getPost, listPosts, listAccounts } from './posts.functions';

export const accountsQuery = queryOptions({ queryKey: ['accounts'], queryFn: () => listAccounts(), staleTime: 5 * 60_000 });

export const postsQuery = queryOptions({ queryKey: ['posts', 'list'], queryFn: () => listPosts() });
export const postQuery = (id: string) =>
  queryOptions({ queryKey: ['posts', 'detail', id], queryFn: () => getPost({ data: { id } }) });

export const STATUS_STYLES: Record<string, string> = {
  Draft: 'bg-white/10 text-white/80',
  Scheduled: 'bg-accent/20 text-accent',
  Published: 'bg-emerald-400/20 text-emerald-300',
  Failed: 'bg-destructive/20 text-red-300',
};
