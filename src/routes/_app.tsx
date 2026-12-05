import { createFileRoute, Link, Outlet, useRouter } from '@tanstack/react-router';
import { WifiOff } from 'lucide-react';
import { LayoutDashboard, PenSquare, Images, Link2, Sparkles } from 'lucide-react';

export const Route = createFileRoute('/_app')({
  ssr: 'data-only',
  beforeLoad: ({ context }) => ({ user: context.user! }),
  component: AppLayout,
  errorComponent: AppError,
});

function AppError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const network = /fetch|network/i.test(error.message);
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="glass max-w-sm space-y-4 p-8 text-center">
        <WifiOff className="mx-auto h-8 w-8 text-primary" />
        <h2 className="text-xl font-bold">{network ? 'Connection hiccup' : 'Something went wrong'}</h2>
        <p className="text-sm text-muted-foreground">{network ? "We couldn't reach the server for a moment." : error.message}</p>
        <button onClick={() => { reset(); router.invalidate(); }} className="ig-gradient rounded-xl px-5 py-2 text-sm font-semibold text-white">Try again</button>
      </div>
    </div>
  );
}

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/compose', label: 'Create', icon: PenSquare },
  { to: '/library', label: 'Library', icon: Images },
  { to: '/accounts', label: 'Accounts', icon: Link2 },
] as const;

function AppLayout() {
  const { user } = Route.useRouteContext();
  return (
    <div className="flex min-h-screen flex-col md:flex-row gap-4 p-3 md:p-5">
      <aside className="glass flex md:w-60 md:flex-col md:sticky md:top-5 md:h-[calc(100vh-2.5rem)] items-center md:items-stretch gap-2 p-3">
        <div className="flex items-center gap-2 px-2 md:py-3">
          <div className="ig-gradient grid h-9 w-9 place-items-center rounded-xl"><Sparkles className="h-5 w-5 text-white" /></div>
          <span className="hidden md:block text-lg font-extrabold tracking-tight">Social Studio</span>
        </div>
        <nav className="flex flex-1 md:flex-col gap-1 justify-end md:justify-start md:mt-4">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} search={to === '/compose' ? {} : undefined}
              activeOptions={{ exact: to === '/' }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
              activeProps={{ className: '!bg-white/15 !text-foreground shadow-inner' }}>
              <Icon className="h-4 w-4" /><span className="hidden md:inline">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="hidden md:flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="ig-gradient grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-white">
            {(user.firstName ?? user.email)[0]?.toUpperCase()}
          </div>
          <div className="min-w-0 text-xs"><div className="truncate font-semibold">{user.name || user.email}</div>
            <div className="truncate text-muted-foreground">{user.email}</div></div>
        </div>
      </aside>
      <main className="flex-1 min-w-0"><Outlet /></main>
    </div>
  );
}
