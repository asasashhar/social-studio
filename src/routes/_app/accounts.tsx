import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Instagram, Facebook, Info, Loader2, CheckCircle2 } from 'lucide-react';
import { accountsQuery } from '../../lib/queries';

export const Route = createFileRoute('/_app/accounts')({ component: Accounts });

function Accounts() {
  const { data: pages, isLoading, error } = useQuery(accountsQuery);
  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">Connected accounts</h1>
      <div className="glass flex items-center gap-3 p-4 text-sm">
        <CheckCircle2 className="h-5 w-5 text-emerald-300" /> Meta account connected
      </div>
      {isLoading && <div className="glass grid place-items-center p-10"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {error && <div className="glass p-5 text-sm text-red-300">{error.message}</div>}
      <div className="grid gap-4 md:grid-cols-2">
        {pages?.map(p => (
          <div key={p.id} className="glass space-y-3 p-5">
            <div className="flex items-center gap-3">
              <div className="ig-gradient grid h-10 w-10 place-items-center rounded-xl"><Facebook className="h-5 w-5 text-white" /></div>
              <div><div className="font-bold">{p.name}</div><div className="text-xs text-muted-foreground">Facebook Page</div></div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3 text-sm">
              <Instagram className="h-4 w-4" />
              {p.igUsername ? <span>@{p.igUsername}</span> : <span className="text-muted-foreground">No Instagram Business account linked</span>}
            </div>
          </div>
        ))}
      </div>
      {pages && pages.length === 0 && (
        <div className="glass flex gap-3 p-5 text-sm">
          <Info className="h-5 w-5 shrink-0 text-accent" />
          <div className="space-y-2">
            <p className="font-semibold">Meta didn't share any Pages with Social Studio</p>
            <ol className="list-decimal space-y-1 pl-4 text-muted-foreground">
              <li>Make sure you're an admin of a Facebook Page.</li>
              <li>For Instagram: switch it to a Business or Creator account and link it to that Page.</li>
              <li>Reconnect Facebook Pages (chat + menu → Integrations) and tick your Page(s) and Instagram account when Meta asks.</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
