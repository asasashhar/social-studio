import { Heart, MessageCircle, Send, Bookmark, ImageOff, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';

export function IgPreview({ media, caption, hashtags, name }: { media: string[]; caption: string; hashtags: string; name: string }) {
  const [i, setI] = useState(0);
  const idx = Math.min(i, Math.max(media.length - 1, 0));
  const handle = name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'yourbrand';
  return (
    <div className="glass-strong mx-auto w-full max-w-sm overflow-hidden">
      <div className="flex items-center gap-3 p-3">
        <div className="ig-gradient rounded-full p-[2px]"><div className="h-8 w-8 rounded-full bg-background" /></div>
        <span className="flex-1 text-sm font-semibold">{handle}</span>
        <MoreHorizontal className="h-4 w-4" />
      </div>
      <div className="relative aspect-square bg-white/5">
        {media[idx] ? <img src={media[idx]} alt="" className="h-full w-full object-cover" />
          : <div className="grid h-full place-items-center text-muted-foreground"><ImageOff className="h-10 w-10" /></div>}
        {media.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {media.map((_, n) => (
              <button key={n} onClick={() => setI(n)} className={`h-1.5 w-1.5 rounded-full ${n === idx ? 'bg-white' : 'bg-white/40'}`} />
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-4 p-3">
        <Heart className="h-6 w-6" /><MessageCircle className="h-6 w-6" /><Send className="h-6 w-6" />
        <Bookmark className="ml-auto h-6 w-6" />
      </div>
      <div className="px-3 pb-4 text-sm whitespace-pre-wrap break-words">
        <span className="font-semibold">{handle}</span> {caption || <span className="text-muted-foreground">Your caption…</span>}
        {hashtags && <p className="mt-1 text-sky-300">{hashtags}</p>}
      </div>
    </div>
  );
}
