import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  Feather,
  Sparkles,
  BookOpen,
  Hourglass,
  Compass,
  Settings,
  RotateCcw,
  ArrowLeft,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandMark } from '@/components/BrandMark';
import type { SpaceSummary, UserSummary } from '@/types/between';

interface AppShellProps {
  basePath: '/app' | '/app/demo';
  user: UserSummary;
  space: SpaceSummary | null;
  isDemo?: boolean;
  onSwitchDemoPartner?: (id: 'demo-alex' | 'demo-sam') => void;
  onResetDemo?: () => void;
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '', label: 'home', icon: Home, end: true },
  { to: '/moments', label: 'moments', icon: Feather },
  { to: '/same-moment', label: 'same moment', icon: Sparkles },
  { to: '/memories', label: 'memories', icon: BookOpen },
  { to: '/capsules', label: 'capsules', icon: Hourglass },
  { to: '/our-world', label: 'our world', icon: Compass },
];

export function AppShell({
  basePath,
  user,
  space,
  isDemo = false,
  onSwitchDemoPartner,
  onResetDemo,
  children,
}: AppShellProps) {
  const location = useLocation();
  const partner = space?.members.find((m) => m.id !== user.id);

  // Mobile bottom nav keeps 5 crisp targets so nothing crowds at 360px.
  const mobileNavItems = NAV_ITEMS.filter((i) => i.to !== '/same-moment');

  return (
    <div className="min-h-dvh bg-paper text-ink flex flex-col lg:flex-row">
      {/* Demo transparency bar on mobile/desktop top */}
      {isDemo && (
        <div className="lg:hidden sticky top-0 z-40 bg-[#f1e9e1] border-b border-terracotta/25 px-3.5 py-2 pt-safe flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-terracotta text-paper shrink-0">
              demo
            </span>
            <span className="text-ink-soft truncate">sample data · alex &amp; sam</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onSwitchDemoPartner && (
              <div className="inline-flex border border-line-strong bg-paper-warm p-0.5">
                {(['demo-alex', 'demo-sam'] as const).map((pid) => {
                  const active = user.id === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onSwitchDemoPartner(pid)}
                      className={`px-2 py-0.5 text-[11px] transition-colors cursor-pointer ${
                        active ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      {pid === 'demo-alex' ? 'alex' : 'sam'}
                    </button>
                  );
                })}
              </div>
            )}
            {onResetDemo && (
              <button
                type="button"
                onClick={onResetDemo}
                className="p-1 text-ink-soft hover:text-terracotta cursor-pointer"
                title="Reset demo sample data"
                aria-label="Reset demo sample data"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Desktop restrained left rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 border-r border-line bg-paper-warm/70 sticky top-0 h-dvh px-6 py-7 justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-8">
            <Link to="/">
              <BrandMark size={22} />
            </Link>
            {isDemo && (
              <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-terracotta/40 bg-terracotta-wash text-terracotta">
                demo
              </span>
            )}
          </div>

          {space && (
            <div className="mb-7 pb-5 border-b border-line/80">
              <p className="stamp-label text-[10px] mb-1">shared space</p>
              <p className="font-serif text-[23px] text-ink leading-tight lowercase">
                {partner
                  ? `${user.displayName.toLowerCase()} & ${partner.displayName.toLowerCase()}`
                  : space.name}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {partner
                  ? 'two lives, one quiet room.'
                  : `waiting for partner · code ${space.inviteCode}`}
              </p>
            </div>
          )}

          <nav className="space-y-1" aria-label="Workspace">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to || 'home'}
                to={`${basePath}${to}`}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 text-sm transition-colors border-l-2 ${
                    isActive
                      ? 'border-terracotta bg-paper-soft/80 text-ink font-medium'
                      : 'border-transparent text-ink-soft hover:text-ink hover:bg-paper-soft/45'
                  }`
                }
              >
                <Icon className="w-4 h-4 stroke-[1.5]" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-4">
          {isDemo && (
            <div className="p-3.5 border border-terracotta/25 bg-[#f4ece4]/70 space-y-2.5">
              <p className="text-[11px] leading-snug text-ink-soft">
                <strong className="font-medium text-ink">sample mode.</strong> switch person to
                experience Same Moment sealing &amp; reveal.
              </p>
              {onSwitchDemoPartner && (
                <div className="grid grid-cols-2 border border-line-strong bg-paper-warm p-0.5">
                  {(['demo-alex', 'demo-sam'] as const).map((pid) => {
                    const active = user.id === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onSwitchDemoPartner(pid)}
                        className={`py-1.5 text-xs transition-colors cursor-pointer ${
                          active ? 'bg-ink text-paper font-medium' : 'text-ink-soft hover:text-ink'
                        }`}
                      >
                        as {pid === 'demo-alex' ? 'alex' : 'sam'}
                      </button>
                    );
                  })}
                </div>
              )}
              {onResetDemo && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-[11px] text-ink-soft hover:text-terracotta pt-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  reset sample data
                </button>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-line/80 flex items-center justify-between gap-2 text-xs text-ink-muted">
            {isDemo ? (
              <Link
                to="/landing"
                className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                about between
              </Link>
            ) : (
              <Link
                to="/app/settings"
                className={`inline-flex items-center gap-1.5 hover:text-ink transition-colors ${
                  location.pathname === '/app/settings' ? 'text-ink font-medium' : ''
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                settings
              </Link>
            )}
            <span className="truncate max-w-[96px]">{user.displayName.toLowerCase()}</span>
          </div>
        </div>
      </aside>

      {/* Mobile compact header for non-demo */}
      {!isDemo && (
        <header className="lg:hidden sticky top-0 z-30 bg-paper/92 backdrop-blur-md border-b border-line px-4 h-14 flex items-center justify-between pt-safe">
          <Link to="/app">
            <BrandMark size={20} />
          </Link>
          <Link
            to="/app/settings"
            className="p-2 text-ink-soft hover:text-ink"
            aria-label="Account and space settings"
          >
            <Settings className="w-4 h-4 stroke-[1.6]" />
          </Link>
        </header>
      )}

      {/* Main workspace content */}
      <main className="flex-1 min-w-0 px-4 sm:px-7 lg:px-10 xl:px-14 py-7 sm:py-9 pb-28 lg:pb-14">
        <div className="max-w-4xl mx-auto">{children}</div>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile workspace"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-paper-warm/95 backdrop-blur-md border-t border-line pb-safe"
      >
        <div className="grid grid-cols-5">
          {mobileNavItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to || 'home'}
              to={`${basePath}${to}`}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] tracking-wide transition-colors ${
                  isActive ? 'text-terracotta font-medium' : 'text-ink-muted'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] stroke-[1.55]" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
