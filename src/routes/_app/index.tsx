import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { FileText, CalendarClock, Send, Plus, Link2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { postsQuery } from '../../lib/queries';
import { PostCard } from '../../components/PostCard';

export const Route = createFileRoute('/_app/')({
  loader: ({ context }) => context.queryClient.query(postsQuery),
  component: Dashboard,
});

function Dashboard() {
  const { data: posts } = useSuspenseQuery(postsQuery);
  const { user } = Route.useRouteContext();
  const count = (s: string) => posts.filter(p => p.status === s).length;
  const stats = [
    { label: 'Drafts', value: count('Draft'), icon: FileText },
    { label: 'Scheduled', value: count('Scheduled'), icon: CalendarClock },
    { label: 'Published', value: count('Published'), icon: Send },
  ];
  return (
    <div className="space-y-6">
      <section className="glass-strong relative overflow-hidden p-6 md:p-8">
        <div className="ig-gradient absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-40 blur-3xl" />
        <p className="text-sm text-muted-foreground">Welcome back{user.firstName ? `, ${user.firstName}` : ''}</p>
        <h1 className="mt-1 text-3xl md:text-4xl font-extrabold tracking-tight">Create something <span className="text-gradient">scroll-stopping</span></h1>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild className="ig-gradient border-0 rounded-xl"><Link to="/compose" search={{}}><Plus className="h-4 w-4" />New post</Link></Button>
          <Button asChild variant="outline" className="rounded-xl bg-white/5"><Link to="/accounts"><Link2 className="h-4 w-4" />Connect accounts</Link></Button>
        </div>
      </section>
      <section className="grid grid-cols-3 gap-3 md:gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="glass p-4 md:p-5">
            <Icon className="h-5 w-5 text-primary" />
            <div className="mt-3 text-2xl md:text-3xl font-bold">{value}</div>
            <div className="text-xs md:text-sm text-muted-foreground">{label}</div>
          </div>
        ))}
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent posts</h2>
          <Link to="/library" className="text-sm text-primary hover:underline">View all</Link>
        </div>
        {posts.length === 0 ? (
          <div className="glass p-10 text-center text-muted-foreground">No posts yet — create your first one.</div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{posts.slice(0, 8).map(p => <PostCard key={p.id} post={p} />)}</div>
        )}
      </section>
    </div>
  );
}
