import { createFileRoute, notFound, useNavigate } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { toast } from 'sonner';
import { Instagram, Facebook, Save, CalendarClock, Send, Loader2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { DateTimePicker } from '@project/components/ui/date-picker';
import { postQuery, accountsQuery } from '../../lib/queries';
import { savePost, publishPost, type PostView } from '../../lib/posts.functions';
import { IgPreview } from '../../components/IgPreview';
import { MediaPicker } from '../../components/MediaPicker';
import { DeleteButton } from '../../components/DeleteButton';

export const Route = createFileRoute('/_app/compose')({
  validateSearch: z.object({ id: z.string().optional() }),
  loaderDeps: ({ search }) => ({ id: search.id }),
  loader: async ({ context, deps }) => {
    if (!deps.id) return;
    try { await context.queryClient.query(postQuery(deps.id)); } catch { throw notFound(); }
  },
  component: ComposePage,
});

function ComposePage() {
  const { id } = Route.useSearch();
  const { data } = useQuery({ ...postQuery(id ?? ''), enabled: !!id });
  if (id && !data) return null;
  return <Composer key={id ?? 'new'} post={id ? data : undefined} />;
}

const PLATFORMS = [{ name: 'Instagram', icon: Instagram }, { name: 'Facebook', icon: Facebook }] as const;
const TYPES = ['Feed', 'Reel', 'Story'] as const;

function Composer({ post }: { post?: PostView }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [f, setF] = useState({
    title: post?.title ?? '', caption: post?.caption ?? '', hashtags: post?.hashtags ?? '',
    media: post?.media ?? [], platforms: (post?.platforms ?? ['Instagram']) as ('Instagram' | 'Facebook')[],
    postType: (post?.postType ?? 'Feed') as (typeof TYPES)[number],
    scheduledFor: post?.scheduledFor ? new Date(post.scheduledFor) : undefined as Date | undefined,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF(s => ({ ...s, [k]: v }));
  const { data: pages } = useQuery(accountsQuery);
  const [pageId, setPageId] = useState<string>();
  const tagCount = (f.hashtags.match(/#\w+/g) ?? []).length;

  const save = useMutation({
    mutationFn: (status: 'Draft' | 'Scheduled') => savePost({ data: { ...f, id: post?.id, status, scheduledFor: f.scheduledFor?.toISOString() ?? null } }),
    onSuccess: async (r, status) => {
      await qc.invalidateQueries({ queryKey: ['posts'] });
      toast.success(status === 'Draft' ? 'Draft saved' : 'Post scheduled');
      if (!post) navigate({ to: '/compose', search: { id: r.id }, replace: true });
    },
    onError: e => toast.error(e.message),
  });
  const publish = useMutation({
    mutationFn: async () => {
      const r = await savePost({ data: { ...f, id: post?.id, status: 'Draft', scheduledFor: null } });
      await publishPost({ data: { id: r.id, pageId: pageId ?? pages?.[0]?.id } });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['posts'] }); toast.success('Published!'); },
    onError: e => { qc.invalidateQueries({ queryKey: ['posts'] }); toast.error(e.message); },
  });
  const busy = save.isPending || publish.isPending;
  const validPlatforms = f.platforms.length > 0;

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-extrabold tracking-tight">{post ? 'Edit post' : 'Create post'}</h1>
          {post && <DeleteButton id={post.id} />}
        </div>
        <section className="glass space-y-3 p-5">
          <Label>Post to</Label>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map(({ name, icon: Icon }) => {
              const on = f.platforms.includes(name);
              return <button key={name} type="button" onClick={() => set('platforms', on ? f.platforms.filter(p => p !== name) : [...f.platforms, name])}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${on ? 'ig-gradient text-white' : 'bg-white/5 text-muted-foreground hover:bg-white/10'}`}>
                <Icon className="h-4 w-4" />{name}</button>;
            })}
            <div className="ml-auto flex rounded-xl bg-white/5 p-1">
              {TYPES.map(t => <button key={t} type="button" onClick={() => set('postType', t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${f.postType === t ? 'bg-white/15' : 'text-muted-foreground'}`}>{t}</button>)}
            </div>
          </div>
          {pages && pages.length > 1 && (
            <select value={pageId ?? pages[0].id} onChange={e => setPageId(e.target.value)} className="w-full rounded-xl border bg-white/5 p-2 text-sm">
              {pages.map(p => <option key={p.id} value={p.id} className="bg-background">{p.name}{p.igUsername ? ` · @${p.igUsername}` : ''}</option>)}
            </select>
          )}
          {pages && pages.length === 0 && <p className="text-xs text-accent">No Pages shared by Meta yet. See Accounts.</p>}
          {!validPlatforms && <p className="text-xs text-red-300">Choose at least one platform</p>}
        </section>
        <section className="glass space-y-3 p-5">
          <Label>Media <span className="text-muted-foreground font-normal">({f.media.length}/10)</span></Label>
          <MediaPicker media={f.media} onChange={m => set('media', m)} />
        </section>
        <section className="glass space-y-3 p-5">
          <Label>Internal title</Label>
          <Input value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Winter launch teaser" className="bg-white/5 rounded-xl" maxLength={200} />
          <div className="flex justify-between"><Label>Caption</Label><Count n={f.caption.length} max={2200} /></div>
          <Textarea value={f.caption} onChange={e => set('caption', e.target.value.slice(0, 2200))} rows={6} placeholder="Write something your audience will love…" className="bg-white/5 rounded-xl" />
          <div className="flex justify-between"><Label>Hashtags</Label><Count n={tagCount} max={30} /></div>
          <Input value={f.hashtags} onChange={e => set('hashtags', e.target.value)} placeholder="#travel #sunset" className="bg-white/5 rounded-xl" />
          {tagCount > 30 && <p className="text-xs text-red-300">Instagram allows up to 30 hashtags</p>}
        </section>
        <section className="glass flex flex-col md:flex-row md:items-end gap-3 p-5">
          <div className="flex-1 space-y-2"><Label>Schedule for</Label>
            <DateTimePicker value={f.scheduledFor} onChange={d => set('scheduledFor', d)} /></div>
          <Button variant="outline" className="rounded-xl bg-white/5" disabled={busy || !validPlatforms} onClick={() => save.mutate('Draft')}>
            <Save className="h-4 w-4" />Save draft</Button>
          <Button variant="outline" className="rounded-xl bg-white/5" disabled={busy || !validPlatforms || !f.scheduledFor} onClick={() => save.mutate('Scheduled')}>
            <CalendarClock className="h-4 w-4" />Schedule</Button>
          <Button className="ig-gradient border-0 rounded-xl" disabled={busy || !validPlatforms || tagCount > 30} onClick={() => publish.mutate()}>
            {publish.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Publish now</Button>
        </section>
      </div>
      <aside className="xl:sticky xl:top-5 xl:self-start space-y-2">
        <p className="text-center text-xs uppercase tracking-widest text-muted-foreground">Live preview</p>
        <IgPreview media={f.media} caption={f.caption} hashtags={f.hashtags} name={f.title} />
      </aside>
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => <div className="text-sm font-semibold">{children}</div>;
const Count = ({ n, max }: { n: number; max: number }) => <span className={`text-xs ${n > max ? 'text-red-300' : 'text-muted-foreground'}`}>{n}/{max}</span>;
