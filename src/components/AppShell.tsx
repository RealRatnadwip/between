import { Link, NavLink } from 'react-router-dom';
import {
  Home,
  Feather,
  Sparkles,
  BookOpen,
  Hourglass,
  Compass,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { UniosBird } from '@/components/UniosBird';
import { UniosPanel } from '@/components/UniosPanel';
import { UniosStoryScene } from '@/components/UniosStoryScene';
import { api } from '@/lib/api';
import { getMemberLabel } from '@/lib/format';
import type { CoachPreferences, SpaceSummary, UserSummary } from '@/types/between';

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
  { to: '', label: 'room', shortLabel: 'room', icon: Home, end: true },
  { to: '/moments', label: 'moments', shortLabel: 'moments', icon: Feather },
  { to: '/same-moment', label: 'same moment', shortLabel: 'same', icon: Sparkles },
  { to: '/memories', label: 'memories', shortLabel: 'diary', icon: BookOpen },
  { to: '/capsules', label: 'letters', shortLabel: 'letters', icon: Hourglass },
  { to: '/our-world', label: 'shelf', shortLabel: 'shelf', icon: Compass },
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
  const selfMember = space?.members.find((m) => m.id === user.id);
  const partner = space?.members.find((m) => m.id !== user.id);
  const selfLabel = selfMember ? getMemberLabel(selfMember) : user.displayName;
  const partnerLabel = partner ? getMemberLabel(partner) : '';
  const mobileNavItems = NAV_ITEMS.filter((i) => i.to !== '/same-moment');
  const [uniosOpen, setUniosOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [coachPrefs, setCoachPrefs] = useState<CoachPreferences>(() => {
    const fallback: CoachPreferences = {
      defaultSaveMemory: true,
      memoryMode: 'standard',
      coachingTone: 'balanced',
      readMoments: false,
      readSameMoment: false,
      walkthroughSeen: false,
      dailyTurnsUsed: 0,
      dailyTurnsLimit: 100,
    };
    try {
      const raw = window.localStorage.getItem(`between:unios:demo-prefs:${user.id}`);
      if (raw) return { ...fallback, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return fallback;
  });
  const [uniosHasUnreadIntro, setUniosHasUnreadIntro] = useState(() => {
    try {
      return window.localStorage.getItem(`between:unios:intro-seen:${user.id}`) !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      setUniosHasUnreadIntro(
        window.localStorage.getItem(`between:unios:intro-seen:${user.id}`) !== '1'
      );
    } catch {
      setUniosHasUnreadIntro(true);
    }
    if (!isDemo) {
      api
        .coachStatus()
        .then((res) => {
          setCoachPrefs(res.preferences);
          if (res.preferences.walkthroughSeen) {
            setUniosHasUnreadIntro(false);
            window.localStorage.setItem(`between:unios:intro-seen:${user.id}`, '1');
          }
        })
        .catch(() => undefined);
    }
  }, [user.id, isDemo]);

  function handleUpdateCoachPrefs(patch: Partial<CoachPreferences>) {
    setCoachPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(`between:unios:demo-prefs:${user.id}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (!isDemo) {
      api.coachUpdatePreferences(patch).catch(() => undefined);
    }
  }

  function handleOpenUnios() {
    if (uniosHasUnreadIntro) {
      setStoryOpen(true);
    } else {
      setUniosOpen(true);
    }
  }

  return (
    <div className="min-h-dvh bg-paper text-ink flex flex-col">
      {/* Honest quiet single-line sample bar when in demo */}
      {isDemo && (
        <div className="bg-paper-soft border-b border-line px-4 sm:px-6 py-1.5 pt-safe">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
            <span>
              sample room — Alex &amp; Sam
            </span>
            <div className="flex items-center gap-3">
              {onSwitchDemoPartner && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-ink-muted">view as</span>
                  {(['demo-alex', 'demo-sam'] as const).map((pid) => {
                    const active = user.id === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onSwitchDemoPartner(pid)}
                        className={`cursor-pointer transition-colors ${
                          active
                            ? 'text-ink underline underline-offset-4 font-medium'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {pid === 'demo-alex' ? 'Alex' : 'Sam'}
                      </button>
                    );
                  })}
                </span>
              )}
              {onResetDemo && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="inline-flex items-center gap-1 text-ink-muted hover:text-rust cursor-pointer"
                  title="Reset sample room"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Flat text-first journal top bar */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm border-b border-line">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <Link
            to={basePath}
            className="text-[15px] font-medium tracking-[-0.01em] text-ink shrink-0"
          >
            between
            {partner && (
              <span className="hidden sm:inline font-normal text-ink-muted">
                {' '}
                / {selfLabel.toLowerCase()} &amp; {partnerLabel.toLowerCase()}
              </span>
            )}
          </Link>

          <nav className="hidden md:flex items-center gap-5" aria-label="Room navigation">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to || 'home'}
                to={`${basePath}${to}`}
                end={end}
                className={({ isActive }) =>
                  `text-[13px] py-1 border-b transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-ink text-ink font-medium'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3.5 text-[13px] shrink-0">
            <button
              type="button"
              onClick={handleOpenUnios}
              className="unios-btn-tactile relative inline-flex items-center gap-1.5 px-2.5 py-1 border border-line bg-paper-warm text-ink-soft hover:text-ink hover:border-ink/40 rounded-[3px] cursor-pointer"
              aria-label={
                uniosHasUnreadIntro
                  ? 'Open unios story and relationship coach'
                  : 'Open unios relationship coach'
              }
            >
              <UniosBird
                size={18}
                variant={uniosHasUnreadIntro ? 'hop' : 'idle'}
                tone={coachPrefs.coachingTone}
              />
              <span>unios</span>
              {uniosHasUnreadIntro && (
                <span
                  aria-label="New story"
                  className="unios-alert-dot absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rust text-paper text-[10px] font-bold flex items-center justify-center shadow-sm"
                >
                  !
                </span>
              )}
            </button>
            {isDemo ? (
              <Link to="/signup" className="text-ink-muted hover:text-rust transition-colors">
                create room
              </Link>
            ) : (
              <Link
                to="/app/settings"
                className="text-ink-muted hover:text-ink transition-colors"
              >
                settings
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Open unboxed paper canvas */}
      <main className="flex-1 w-full px-4 sm:px-6 pt-8 sm:pt-12 pb-24 md:pb-20">
        <div className="max-w-4xl mx-auto">{children}</div>
      </main>

      {/* Flat quiet mobile bottom bar */}
      <nav
        aria-label="Mobile room navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/96 border-t border-line pb-safe"
      >
        <div className="grid grid-cols-5">
          {mobileNavItems.map(({ to, shortLabel, icon: Icon, end }) => (
            <NavLink
              key={to || 'home'}
              to={`${basePath}${to}`}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[52px] text-[10px] transition-colors ${
                  isActive ? 'text-ink font-medium' : 'text-ink-faint'
                }`
              }
            >
              <Icon className="w-[17px] h-[17px] stroke-[1.45]" />
              <span>{shortLabel}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Fullscreen interactive arrival story with audio & outfit wardrobe */}
      <UniosStoryScene
        open={storyOpen}
        prefs={coachPrefs}
        userName={user.displayName}
        onUpdatePrefs={handleUpdateCoachPrefs}
        onClose={() => setStoryOpen(false)}
        onComplete={() => {
          setStoryOpen(false);
          setUniosHasUnreadIntro(false);
          try {
            window.localStorage.setItem(`between:unios:intro-seen:${user.id}`, '1');
          } catch {
            // ignore
          }
          setUniosOpen(true);
        }}
      />

      {/* Private per-user AI relationship coach panel */}
      <UniosPanel
        open={uniosOpen}
        onClose={() => setUniosOpen(false)}
        user={user}
        isDemo={isDemo}
        externalPrefs={coachPrefs}
        onExternalPrefsChange={(next) => setCoachPrefs(next)}
        onReplayStory={() => {
          setUniosOpen(false);
          setStoryOpen(true);
        }}
        onIntroComplete={() => {
          setUniosHasUnreadIntro(false);
          try {
            window.localStorage.setItem(`between:unios:intro-seen:${user.id}`, '1');
          } catch {
            // ignore
          }
        }}
      />
    </div>
  );
}
