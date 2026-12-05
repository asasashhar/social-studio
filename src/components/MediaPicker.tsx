import { useUpload } from 'zitejs/upload';
import { toast } from 'sonner';
import { ImagePlus, Loader2, X } from 'lucide-react';

export function MediaPicker({ media, onChange }: { media: string[]; onChange: (m: string[]) => void }) {
  const { upload, isUploading } = useUpload();
  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, 10 - media.length)) urls.push((await upload(f)).url);
      onChange([...media, ...urls]);
    } catch {
      toast.error('Upload failed, please try again');
    }
  };
  return (
    <div className="grid grid-cols-4 gap-2">
      {media.map((url, n) => (
        <div key={url} className="group relative aspect-square overflow-hidden rounded-xl">
          <img src={url} alt="" className="h-full w-full object-cover" />
          <button type="button" onClick={() => onChange(media.filter((_, k) => k !== n))}
            className="absolute right-1 top-1 rounded-full bg-black/60 p-1 opacity-0 transition group-hover:opacity-100"><X className="h-3 w-3" /></button>
        </div>
      ))}
      {media.length < 10 && (
        <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border border-dashed border-white/20 bg-white/5 text-muted-foreground transition hover:bg-white/10">
          {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <input type="file" accept="image/*,video/*" multiple hidden disabled={isUploading} onChange={e => onFiles(e.target.files)} />
        </label>
      )}
    </div>
  );
}
