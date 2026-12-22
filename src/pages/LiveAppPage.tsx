import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { BrandMark } from '@/components/BrandMark';
import { HomeView } from '@/components/views/HomeView';
import { MomentsView } from '@/components/views/MomentsView';
import { SameMomentView } from '@/components/views/SameMomentView';
import { MemoriesView } from '@/components/views/MemoriesView';
import { CapsulesView } from '@/components/views/CapsulesView';
import { OurWorldView } from '@/components/views/OurWorldView';
import { SettingsView } from '@/components/views/SettingsView';
import { api, ApiError } from '@/lib/api';
import type { SpaceOverviewPayload } from '@/types/between';

export function LiveAppPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<SpaceOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  // Onboarding state when user has account but no space yet
  const [spaceName, setSpaceName] = useState('our little space');
  const [inviteCode, setInviteCode] = useState('');
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [onboardingBusy, setOnboardingBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.getOverview();
      setOverview(data);
      setUnauthenticated(false);
      setDbError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUnauthenticated(true);
      } else if (err instanceof ApiError && err.status === 503) {
        setDbError(err.message);
      } else {
        setDbError('Could not load your shared space right now.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-dvh bg-paper flex items-center justify-center px-6">
        <div className="text-center space-y-3">
          <BrandMark className="justify-center" />
          <p className="stamp-label">opening your space...</p>
        </div>
      </div>
    );
  }

  if (unauthenticated) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (dbError || !overview) {
    return (
      <div className="min-h-dvh bg-paper flex flex-col items-center justify-center px-6 text-center">
        <BrandMark className="mb-6" />
        <p className="stamp-label text-terracotta mb-2">live backend unavailable</p>
        <h1 className="editorial-heading text-[36px] text-ink lowercase max-w-md">
          connect neon postgresql to open live spaces.
        </h1>
        <p className="mt-3 text-sm text-ink-soft max-w-md leading-relaxed">
          {dbError || 'Configure DATABASE_URL in your environment, or explore the complete demo space.'}
        </p>
        <div className="mt-7 flex flex-wrap gap-3 justify-center">
          <Link
            to="/app/demo"
            className="bg-ink text-paper px-5 py-2.5 text-sm hover:bg-terracotta transition-colors"
          >
            open sample demo
          </Link>
          <Link
            to="/landing"
            className="border border-line-strong bg-paper-warm px-5 py-2.5 text-sm text-ink-soft hover:text-ink"
          >
            back to landing
          </Link>
        </div>
      </div>
    );
  }

  async function handleLogout() {
    await api.logout();
    navigate('/landing', { replace: true });
  }

  async function handleCreateSpace(e: FormEvent) {
    e.preventDefault();
    setOnboardingError(null);
    setOnboardingBusy(true);
    try {
      const next = await api.createSpace(spaceName.trim() || 'our little space');
      setOverview(next);
    } catch (err) {
      setOnboardingError(err instanceof Error ? err.message : 'could not create space.');
    } finally {
      setOnboardingBusy(false);
    }
  }

  async function handleJoinSpace(e: FormEvent) {
    e.preventDefault();
    setOnboardingError(null);
    setOnboardingBusy(true);
    try {
      const next = await api.joinSpace(inviteCode.trim());
      setOverview(next);
    } catch (err) {
      setOnboardingError(err instanceof Error ? err.message : 'could not join space.');
    } finally {
      setOnboardingBusy(false);
    }
  }

  // Space onboarding for newly registered user without a space
  if (!overview.space) {
    return (
      <div className="min-h-dvh bg-paper flex flex-col">
        <header className="px-6 h-16 flex items-center justify-between max-w-4xl mx-auto w-full">
          <BrandMark />
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            sign out
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center px-5 py-10">
          <div className="w-full max-w-2xl space-y-6 animate-settle">
            <div className="text-center">
              <p className="stamp-label text-sage mb-2">welcome, {overview.user.displayName.toLowerCase()}</p>
              <h1 className="editorial-heading text-[40px] sm:text-[50px] text-ink lowercase">
                open your shared space.
              </h1>
              <p className="mt-2 text-sm text-ink-soft">
                create a new private room for two, or enter your partner&apos;s invite code.
              </p>
            </div>

            {onboardingError && (
              <p role="alert" className="text-xs text-terracotta text-center bg-terracotta-wash/60 border border-terracotta/30 p-3">
                {onboardingError}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-5">
              <form onSubmit={handleCreateSpace} className="paper-card p-6 space-y-4">
                <p className="stamp-label text-terracotta">start a new space</p>
                <input
                  type="text"
                  maxLength={80}
                  value={spaceName}
                  onChange={(e) => setSpaceName(e.target.value)}
                  placeholder="name your space"
                  className="w-full px-3 py-2.5 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta"
                />
                <button
                  type="submit"
                  disabled={onboardingBusy}
                  className="w-full bg-ink text-paper py-2.5 text-xs font-medium hover:bg-terracotta transition-colors cursor-pointer"
                >
                  create space
                </button>
              </form>

              <form onSubmit={handleJoinSpace} className="paper-card p-6 space-y-4">
                <p className="stamp-label text-sage">join your partner</p>
                <input
                  type="text"
                  maxLength={24}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="ABCD-EFGH"
                  className="w-full px-3 py-2.5 text-sm font-mono uppercase tracking-wider bg-paper border border-line-strong outline-none focus:border-terracotta"
                />
                <button
                  type="submit"
                  disabled={onboardingBusy || !inviteCode.trim()}
                  className="w-full border border-ink text-ink py-2.5 text-xs font-medium hover:bg-ink hover:text-paper transition-colors cursor-pointer disabled:opacity-50"
                >
                  join with code
                </button>
              </form>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <AppShell basePath="/app" user={overview.user} space={overview.space}>
      <Routes>
        <Route
          index
          element={
            <HomeView
              basePath="/app"
              user={overview.user}
              space={overview.space}
              moments={overview.moments}
              sameMomentSessions={overview.sameMomentSessions}
              memories={overview.memories}
              capsules={overview.capsules}
              onSaveMomentToMemory={async (id) => {
                const next = await api.saveMomentAsMemory(id);
                setOverview(next);
              }}
            />
          }
        />
        <Route
          path="moments"
          element={
            <MomentsView
              user={overview.user}
              moments={overview.moments}
              onCreateMoment={async (payload) => {
                await api.createMoment(payload);
                await load();
              }}
              onSaveToMemory={async (id) => {
                const next = await api.saveMomentAsMemory(id);
                setOverview(next);
              }}
            />
          }
        />
        <Route
          path="same-moment"
          element={
            <SameMomentView
              user={overview.user}
              space={overview.space}
              prompts={overview.sameMomentPrompts}
              sessions={overview.sameMomentSessions}
              onStartSession={async (promptId, promptText) => {
                const next = await api.createSameMomentSession({ promptId, promptText });
                setOverview(next);
              }}
              onRespond={async (sessionId, body) => {
                const next = await api.respondToSameMoment(sessionId, body);
                setOverview(next);
              }}
              onReveal={async (sessionId) => {
                const next = await api.revealSameMoment(sessionId);
                setOverview(next);
              }}
              onSaveMemory={async (sessionId) => {
                const next = await api.saveSameMomentAsMemory(sessionId);
                setOverview(next);
              }}
            />
          }
        />
        <Route path="memories" element={<MemoriesView memories={overview.memories} />} />
        <Route
          path="capsules"
          element={
            <CapsulesView
              capsules={overview.capsules}
              onCreateCapsule={async (payload) => {
                const next = await api.createCapsule(payload);
                setOverview(next);
              }}
              onOpenCapsule={async (id) => {
                const next = await api.openCapsule(id);
                setOverview(next);
              }}
            />
          }
        />
        <Route
          path="our-world"
          element={
            <OurWorldView
              basePath="/app"
              objects={overview.sharedObjects}
              memories={overview.memories}
              moments={overview.moments}
              onAddObject={async (payload) => {
                const next = await api.addSharedObject(payload);
                setOverview(next);
              }}
            />
          }
        />
        <Route
          path="settings"
          element={
            <SettingsView user={overview.user} space={overview.space} onLogout={handleLogout} />
          }
        />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </AppShell>
  );
}
