import { Link } from '@tanstack/react-router';
import { ImageOff, Instagram, Facebook, CalendarClock } from 'lucide-react';
import { ClientOnly } from '@tanstack/react-router';
import { format } from 'date-fns';
import type { PostView } from '../lib/posts.functions';
import { STATUS_STYLES } from '../lib/queries';

export function PostCard({ post }: { post: PostView }) {
  return (
    <Link to="/compose" search={{ id: post.id }}
      className="glass group overflow-hidden transition hover:-translate-y-1 hover:bg-white/10">
      <div className="aspect-square overflow-hidden bg-white/5">
        {post.media[0] ? (
          <img src={post.media[0]} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>
        )}
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[post.status] ?? ''}`}>{post.status}</span>
          <div className="flex gap-1 text-muted-foreground">
            {post.platforms.includes('Instagram') && <Instagram className="h-4 w-4" />}
            {post.platforms.includes('Facebook') && <Facebook className="h-4 w-4" />}
          </div>
        </div>
        <p className="line-clamp-2 text-sm font-medium">{post.caption || post.title}</p>
        {post.scheduledFor && post.status === 'Scheduled' && (
          <p className="flex items-center gap-1.5 text-xs text-accent"><CalendarClock className="h-3.5 w-3.5" />
            <ClientOnly fallback="…">{format(new Date(post.scheduledFor), 'MMM d, h:mm a')}</ClientOnly></p>
        )}
      </div>
    </Link>
  );
}
