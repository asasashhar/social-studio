import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { postsQuery } from '../../lib/queries';
import { PostCard } from '../../components/PostCard';

export const Route = createFileRoute('/_app/library')({
  loader: ({ context }) => context.queryClient.query(postsQuery),
  component: Library,
});

const FILTERS = ['All', 'Draft', 'Scheduled', 'Published', 'Failed'];
const PAGE = 24;

function Library() {
  const { data: posts } = useSuspenseQuery(postsQuery);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [shown, setShown] = useState(PAGE);
  const filtered = posts.filter(p =>
    (status === 'All' || p.status === status) &&
    `${p.title} ${p.caption} ${p.hashtags}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight">Content library</h1>
      <div className="glass flex flex-col md:flex-row gap-3 p-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search captions & hashtags" className="pl-9 bg-white/5 rounded-xl" />
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTERS.map(f => (
            <button key={f} onClick={() => setStatus(f)}
              className={`rounded-xl px-3 py-2 text-sm font-medium transition ${status === f ? 'ig-gradient text-white' : 'text-muted-foreground hover:bg-white/10'}`}>{f}</button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="glass p-10 text-center text-muted-foreground">No posts match.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">{filtered.slice(0, shown).map(p => <PostCard key={p.id} post={p} />)}</div>
      )}
      {filtered.length > shown && (
        <div className="text-center"><button onClick={() => setShown(s => s + PAGE)} className="glass px-5 py-2 text-sm hover:bg-white/10">Load more</button></div>
      )}
    </div>
  );
}
