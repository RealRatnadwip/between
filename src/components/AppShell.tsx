import { Link, NavLink } from 'react-router-dom';
import {
  Home,
  Feather,
  Sparkles,
  BookOpen,
  Hourglass,
  Compass,
  Settings,
  RotateCcw,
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
  { to: '', label: 'our room', shortLabel: 'room', icon: Home, end: true },
  { to: '/moments', label: 'moments', shortLabel: 'moments', icon: Feather },
  { to: '/same-moment', label: 'same moment', shortLabel: 'same', icon: Sparkles },
  { to: '/memories', label: 'memories', shortLabel: 'memories', icon: BookOpen },
  { to: '/capsules', label: 'capsules', shortLabel: 'letters', icon: Hourglass },
  { to: '/our-world', label: 'keepsakes', shortLabel: 'world', icon: Compass },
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
  const partner = space?.members.find((m) => m.id !== user.id);

  // Mobile floating dock keeps 5 calm touch targets; Same Moment is front-and-center in Our Room.
  const mobileNavItems = NAV_ITEMS.filter((i) => i.to !== '/same-moment');

  return (
    <div className="min-h-dvh text-ink flex flex-col">
      {/* Gentle parchment notice when visiting sample room — honest, never corporate */}
      {isDemo && (
        <div className="bg-[#f1e9de]/85 border-b border-line/80 px-4 py-2 pt-safe">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
            <p className="leading-snug">
              <span className="font-serif italic text-[15px] text-terracotta mr-1.5">sample room</span>
              <span className="hidden sm:inline">
                visiting alex &amp; sam&apos;s fictional space.
              </span>
            </p>

            <div className="flex items-center gap-2">
              {onSwitchDemoPartner && (
                <div className="inline-flex items-center rounded-full bg-paper-warm/90 border border-line-strong/80 p-0.5">
                  {(['demo-alex', 'demo-sam'] as const).map((pid) => {
                    const active = user.id === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onSwitchDemoPartner(pid)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-terracotta text-paper font-medium'
                            : 'text-ink-soft hover:text-ink'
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
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-ink-muted hover:text-terracotta transition-colors cursor-pointer"
                  title="Reset sample room"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">reset</span>
                </button>
              )}
              <Link
                to="/signup"
                className="hidden md:inline-flex text-[11px] text-terracotta hover:underline underline-offset-4 ml-1"
              >
                make your own room →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Airy translucent top navigation — no SaaS left sidebar */}
      <header className="sticky top-0 z-30 bg-paper/82 backdrop-blur-md border-b border-line/65">
        <div className="max-w-5xl mx-auto px-4 sm:px-7 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={basePath} className="shrink-0">
              <BrandMark size={22} withWordmark={false} />
            </Link>
            <div className="min-w-0">
              <Link
                to={basePath}
                className="block font-serif text-[21px] leading-none text-ink lowercase truncate"
              >
                {partner
                  ? `${user.displayName.toLowerCase()} & ${partner.displayName.toLowerCase()}`
                  : space?.name || 'between'}
              </Link>
            </div>
          </div>

          <nav
            className="hidden md:flex items-center gap-1 rounded-full bg-paper-warm/75 border border-line/80 p-1"
            aria-label="Room navigation"
          >
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to || 'home'}
                to={`${basePath}${to}`}
                end={end}
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-paper-soft text-ink font-medium'
                      : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isDemo ? (
              <Link
                to="/landing"
                className="text-xs text-ink-muted hover:text-ink px-2.5 py-1.5 rounded-full hover:bg-paper-soft/70 transition-colors"
              >
                story
              </Link>
            ) : (
              <Link
                to="/app/settings"
                className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink px-3 py-1.5 rounded-full hover:bg-paper-soft/75 transition-colors"
                aria-label="Room settings and invite link"
              >
                <Settings className="w-3.5 h-3.5 stroke-[1.6]" />
                <span className="hidden sm:inline">room</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Open centered room canvas */}
      <main className="flex-1 w-full px-4 sm:px-7 pt-8 sm:pt-12 pb-28 md:pb-16">
        <div className="max-w-4xl mx-auto">{children}</div>
      </main>

      {/* Soft floating mobile dock */}
      <nav
        aria-label="Mobile room navigation"
        className="md:hidden fixed bottom-3 inset-x-3 z-40 rounded-full bg-paper-warm/94 backdrop-blur-md border border-line-strong/75 shadow-[0_12px_30px_-14px_rgba(49,45,40,0.28)] px-2 py-1.5"
      >
        <div className="grid grid-cols-5">
          {mobileNavItems.map(({ to, shortLabel, icon: Icon, end }) => (
            <NavLink
              key={to || 'home'}
              to={`${basePath}${to}`}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[10px] transition-colors ${
                  isActive ? 'text-terracotta font-medium bg-terracotta-wash/55' : 'text-ink-muted'
                }`
              }
            >
              <Icon className="w-[17px] h-[17px] stroke-[1.55]" />
              <span>{shortLabel}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
