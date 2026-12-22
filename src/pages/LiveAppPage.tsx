import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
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
import type { SpaceOverviewPayload, SpotifyListeningPayload } from '@/types/between';

export function LiveAppPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<SpaceOverviewPayload | null>(null);
  const [listening, setListening] = useState<SpotifyListeningPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  // Onboarding state when user has account but no space yet
  const [spaceName, setSpaceName] = useState('our little space');
  const [inviteCode, setInviteCode] = useState('');
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [onboardingBusy, setOnboardingBusy] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const overviewHashRef = useRef<string>('');
  const listeningHashRef = useRef<string>('');
  const overviewInFlightRef = useRef(false);
  const listeningInFlightRef = useRef(false);

  const applyOverview = useCallback((data: SpaceOverviewPayload) => {
    const hash = JSON.stringify(data);
    if (hash !== overviewHashRef.current) {
      overviewHashRef.current = hash;
      setOverview(data);
    }
  }, []);

  const load = useCallback(async (silent = false) => {
    if (overviewInFlightRef.current) return;
    overviewInFlightRef.current = true;
    try {
      const data = await api.getOverview();
      applyOverview(data);
      setUnauthenticated(false);
      setDbError(null);
    } catch (err) {
      if (silent) return;
      if (err instanceof ApiError && err.status === 401) {
        setUnauthenticated(true);
      } else if (err instanceof ApiError && err.status === 503) {
        setDbError(err.message);
      } else {
        setDbError('Could not load your shared space right now.');
      }
    } finally {
      overviewInFlightRef.current = false;
      if (!silent) setLoading(false);
    }
  }, [applyOverview]);

  const loadListening = useCallback(async () => {
    if (listeningInFlightRef.current) return;
    listeningInFlightRef.current = true;
    try {
      const data = await api.spotifyListening();
      const hash = JSON.stringify(data);
      if (hash !== listeningHashRef.current) {
        listeningHashRef.current = hash;
        setListening(data);
      }
    } catch {
      // Quietly ignore transient Spotify polling failures.
    } finally {
      listeningInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  // Live auto-update polling: partner events appear automatically without refreshing.
  useEffect(() => {
    if (unauthenticated || dbError) return;

    const syncAll = () => {
      if (document.visibilityState !== 'visible') return;
      load(true);
      if (overview?.space) {
        loadListening();
      }
    };

    const roomInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, 6_000);

    const spotifyInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && overview?.space) {
        loadListening();
      }
    }, 15_000);

    if (overview?.space) {
      loadListening();
    }

    document.addEventListener('visibilitychange', syncAll);
    window.addEventListener('focus', syncAll);
    return () => {
      window.clearInterval(roomInterval);
      window.clearInterval(spotifyInterval);
      document.removeEventListener('visibilitychange', syncAll);
      window.removeEventListener('focus', syncAll);
    };
  }, [overview?.space?.id, unauthenticated, dbError, load, loadListening]);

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
          <Link to="/app/demo" className="btn-warm">
            open sample room
          </Link>
          <Link to="/landing" className="btn-soft">
            back to story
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

  async function handleDeleteAccount(e: FormEvent) {
    e.preventDefault();
    if (!deletePassword) {
      setOnboardingError('Enter your password to delete your account.');
      return;
    }
    setOnboardingError(null);
    setDeletingAccount(true);
    try {
      await api.deleteAccount(deletePassword);
      navigate('/landing', { replace: true });
    } catch (err) {
      setOnboardingError(err instanceof Error ? err.message : 'Could not delete your account.');
      setDeletingAccount(false);
    }
  }

  // Space onboarding for newly registered user without a space
  if (!overview.space) {
    return (
      <div className="min-h-dvh flex flex-col">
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
          <div className="w-full max-w-2xl space-y-7 animate-settle">
            <div className="text-center space-y-2">
              <p className="font-serif italic text-[20px] text-sage">
                welcome home, {overview.user.displayName.toLowerCase()}
              </p>
              <h1 className="editorial-heading text-[42px] sm:text-[52px] text-ink lowercase">
                open your room for two.
              </h1>
              <p className="text-sm text-ink-soft max-w-md mx-auto leading-relaxed">
                start a new quiet room and share the link, or paste the invite code your partner
                sent you.
              </p>
            </div>

            {onboardingError && (
              <p role="alert" className="text-xs text-terracotta text-center bg-terracotta-wash/65 rounded-2xl p-3">
                {onboardingError}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-5">
              <form onSubmit={handleCreateSpace} className="tracing-sheet p-6 sm:p-7 space-y-4">
                <p className="font-serif italic text-[19px] text-terracotta">start a new room</p>
                <input
                  type="text"
                  maxLength={80}
                  value={spaceName}
                  onChange={(e) => setSpaceName(e.target.value)}
                  placeholder="our little space"
                  className="field-quiet"
                />
                <button
                  type="submit"
                  disabled={onboardingBusy}
                  className="btn-warm w-full"
                >
                  open our room
                </button>
              </form>

              <form onSubmit={handleJoinSpace} className="paper-card p-6 sm:p-7 space-y-4">
                <p className="font-serif italic text-[19px] text-sage">step into theirs</p>
                <input
                  type="text"
                  maxLength={24}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="ABCD-EFGH"
                  className="field-quiet font-mono uppercase tracking-wider"
                />
                <button
                  type="submit"
                  disabled={onboardingBusy || !inviteCode.trim()}
                  className="btn-soft w-full"
                >
                  join with code
                </button>
              </form>
            </div>

            <div className="pt-4 border-t border-line text-center space-y-3">
              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteAccount(true);
                    setOnboardingError(null);
                  }}
                  className="text-xs text-ink-faint hover:text-rust underline underline-offset-4 cursor-pointer"
                >
                  Delete account
                </button>
              ) : (
                <form
                  onSubmit={handleDeleteAccount}
                  className="max-w-xs mx-auto space-y-2.5 text-left"
                >
                  <label htmlFor="onboard-delete-pw" className="block text-xs text-ink-muted">
                    Confirm password to permanently delete {overview.user.email || 'your account'}
                  </label>
                  <input
                    id="onboard-delete-pw"
                    type="password"
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Your password"
                    className="field-quiet !py-2 !text-sm"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={deletingAccount}
                      className="bg-rust text-paper text-xs px-4 py-1.5 rounded-[3px] hover:bg-ink transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {deletingAccount ? 'Deleting...' : 'Delete account'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteAccount(false);
                        setDeletePassword('');
                      }}
                      className="text-xs text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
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
              partnerListening={listening?.partner || null}
              selfListening={listening?.self || null}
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
              onDeleteObject={async (id) => {
                const next = await api.deleteSharedObject(id);
                setOverview(next);
              }}
            />
          }
        />
        <Route
          path="settings"
          element={
            <SettingsView
              user={overview.user}
              space={overview.space}
              onSpaceUpdated={async () => {
                await load();
                await loadListening();
              }}
              onLogout={handleLogout}
            />
          }
        />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </AppShell>
  );
}
