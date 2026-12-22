import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, DoorOpen } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { api, ApiError } from '@/lib/api';
import type { SpaceInvitePreview } from '@/types/between';

export const PENDING_INVITE_STORAGE_KEY = 'between_pending_invite';

export function JoinSpacePage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const normalizedCode = code.trim().toUpperCase();

  const [preview, setPreview] = useState<SpaceInvitePreview | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string; displayName: string } | null>(null);
  const [currentSpaceId, setCurrentSpaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!normalizedCode) {
      setError('this invite link looks incomplete.');
      setLoading(false);
      return;
    }

    try {
      sessionStorage.setItem(PENDING_INVITE_STORAGE_KEY, normalizedCode);
    } catch {
      // ignore storage restrictions
    }

    let active = true;
    Promise.all([
      api.previewInvite(normalizedCode),
      api.me().catch(() => null),
    ])
      .then(([inviteRes, meRes]) => {
        if (!active) return;
        setPreview(inviteRes.invite);
        if (meRes) {
          setCurrentUser(meRes.user);
          if (meRes.space) {
            setCurrentSpaceId(meRes.space.id);
            if (meRes.space.inviteCode.toUpperCase() === normalizedCode) {
              try {
                sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
              } catch {
                // ignore
              }
              navigate('/app', { replace: true });
            }
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('could not check this invite right now.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [normalizedCode, navigate]);

  async function handleStepInside() {
    setJoining(true);
    setError(null);
    try {
      await api.joinSpace(normalizedCode);
      try {
        sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
      } catch {
        // ignore
      }
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not enter this room.');
      setJoining(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col px-5 py-8">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <Link to="/">
          <BrandMark />
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-md tracing-sheet p-8 sm:p-10 text-center space-y-6 animate-settle">
          <div className="mx-auto w-12 h-12 rounded-full bg-terracotta-wash flex items-center justify-center text-terracotta">
            <DoorOpen className="w-5 h-5 stroke-[1.5]" />
          </div>

          {loading ? (
            <div className="space-y-2 py-4">
              <p className="font-serif text-[28px] text-ink">checking the door...</p>
              <p className="text-sm text-ink-muted">just a quiet second.</p>
            </div>
          ) : error && !preview ? (
            <div className="space-y-4">
              <h1 className="editorial-heading text-[34px] text-ink lowercase">
                we couldn&apos;t find this room.
              </h1>
              <p className="text-sm text-ink-soft leading-relaxed">{error}</p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link to="/landing" className="btn-soft">
                  back home
                </Link>
                <Link to="/signup" className="btn-warm">
                  start a room
                </Link>
              </div>
            </div>
          ) : preview ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="stamp-label text-terracotta">an invitation for two</p>
                <h1 className="editorial-heading text-[38px] sm:text-[42px] text-ink lowercase">
                  {preview.creatorName.toLowerCase()} left the door open.
                </h1>
                <p className="text-sm text-ink-soft leading-relaxed">
                  step into <span className="font-serif italic text-[20px] text-ink">{preview.spaceName}</span>
                </p>
              </div>

              {error && (
                <p role="alert" className="text-xs text-terracotta bg-terracotta-wash/70 rounded-xl p-3">
                  {error}
                </p>
              )}

              {preview.isFull && !currentSpaceId ? (
                <p className="text-sm text-ink-muted leading-relaxed">
                  both people are already inside this room. ask your partner if you already joined
                  with another email.
                </p>
              ) : currentUser ? (
                <div className="space-y-3 pt-1">
                  <p className="text-xs text-ink-muted">
                    signed in as {currentUser.displayName.toLowerCase()}
                  </p>
                  <button
                    type="button"
                    disabled={joining}
                    onClick={handleStepInside}
                    className="btn-warm w-full"
                  >
                    <span>{joining ? 'stepping inside...' : 'step inside our room'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <Link
                    to={`/signup?invite=${encodeURIComponent(preview.inviteCode)}`}
                    className="btn-warm w-full"
                  >
                    <span>create account &amp; enter</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to={`/login?invite=${encodeURIComponent(preview.inviteCode)}`}
                    className="btn-soft w-full"
                  >
                    i already have an account
                  </Link>
                  <p className="text-xs text-ink-muted pt-1">
                    once you sign in, you&apos;ll land straight inside this room every time.
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
