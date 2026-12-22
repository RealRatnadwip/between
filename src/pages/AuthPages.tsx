import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Info } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { PENDING_INVITE_STORAGE_KEY } from '@/pages/JoinSpacePage';
import { api, ApiError } from '@/lib/api';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') || '/app';

  const queryInvite = searchParams.get('invite')?.trim().toUpperCase() || '';
  const storedInvite = (() => {
    try {
      return sessionStorage.getItem(PENDING_INVITE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  })();
  const inviteCode = queryInvite || storedInvite;

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteLabel, setInviteLabel] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [healthError, setHealthError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) {
          setDbConfigured(res.databaseConfigured);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (active) {
          setHealthError(true);
          setDbConfigured(null);
        }
      });

    if (inviteCode) {
      try {
        sessionStorage.setItem(PENDING_INVITE_STORAGE_KEY, inviteCode);
      } catch {
        // ignore
      }
      api
        .previewInvite(inviteCode)
        .then((res) => {
          if (active && !res.invite.isFull) {
            setInviteLabel(`${res.invite.creatorName.toLowerCase()}’s room — ${res.invite.spaceName}`);
          }
        })
        .catch(() => {
          // silently ignore if invite preview cannot be fetched
        });
    }

    return () => {
      active = false;
    };
  }, [inviteCode]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        await api.signup({
          email,
          displayName,
          password,
          timezone,
          inviteCode: inviteCode || undefined,
        });
      } else {
        await api.login({
          email,
          password,
          inviteCode: inviteCode || undefined,
        });
      }

      if (inviteCode) {
        try {
          sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
        } catch {
          // ignore
        }
      }

      navigate(nextPath.startsWith('/app') ? nextPath : '/app', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach the server right now. You can still visit Alex & Sam’s sample room.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const switchQuery = inviteCode ? `?invite=${encodeURIComponent(inviteCode)}` : '';

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="px-5 sm:px-8 h-16 flex items-center justify-between max-w-5xl w-full mx-auto">
        <Link to="/">
          <BrandMark />
        </Link>
        <Link to="/app/demo" className="text-sm text-terracotta hover:underline underline-offset-4">
          peek inside a sample room
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md tracing-sheet p-7 sm:p-10 animate-settle">
          <p className="font-serif italic text-[19px] text-terracotta mb-1">
            {inviteCode
              ? 'someone left the door open'
              : mode === 'login'
              ? 'welcome back home'
              : 'a quiet place for two'}
          </p>
          <h1 className="editorial-heading text-[38px] sm:text-[44px] text-ink lowercase">
            {mode === 'login' ? 'step back inside.' : 'start your little room.'}
          </h1>
          <p className="mt-2.5 text-sm text-ink-soft leading-relaxed">
            {inviteLabel
              ? `sign in and you’ll walk straight into ${inviteLabel}.`
              : mode === 'login'
              ? 'once you sign in, you land straight inside your shared room.'
              : 'create your account first, then send your person one private link.'}
          </p>

          {healthError && (
            <div className="mt-5 p-3.5 rounded-2xl bg-terracotta-wash/60 border border-terracotta/20 text-xs text-ink-soft leading-relaxed flex gap-2.5">
              <Info className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-ink">server API could not be reached.</p>
                <p className="mt-1">
                  check <code>/api/health</code> logs on Vercel, or wander through{' '}
                  <Link to="/app/demo" className="underline text-terracotta">
                    alex &amp; sam&apos;s sample room
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}

          {dbConfigured === false && (
            <div className="mt-5 p-3.5 rounded-2xl bg-terracotta-wash/60 border border-terracotta/20 text-xs text-ink-soft leading-relaxed flex gap-2.5">
              <Info className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-ink">live database not connected yet here.</p>
                <p className="mt-1">
                  real accounts need Neon <code>DATABASE_URL</code>. meanwhile, you can wander
                  through{' '}
                  <Link to="/app/demo" className="underline text-terracotta">
                    alex &amp; sam&apos;s sample room
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="displayName" className="block text-xs text-ink-muted mb-1.5 ml-1">
                  what they call you
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="your name"
                  className="field-quiet"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-xs text-ink-muted mb-1.5 ml-1">
                email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="field-quiet"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs text-ink-muted mb-1.5 ml-1">
                password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'at least 8 characters' : 'your password'}
                className="field-quiet"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-terracotta bg-terracotta-wash/65 rounded-xl p-3">
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} className="btn-warm w-full mt-2">
              <span>
                {submitting
                  ? mode === 'login'
                    ? 'opening the door...'
                    : 'making room...'
                  : inviteCode
                  ? mode === 'login'
                    ? 'sign in & enter our room'
                    : 'join our room'
                  : mode === 'login'
                  ? 'step into our room'
                  : 'create my account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-line/75 flex items-center justify-between gap-2 text-xs text-ink-soft">
            {mode === 'login' ? (
              <span>
                new here?{' '}
                <Link
                  to={`/signup${switchQuery}`}
                  className="text-ink underline underline-offset-4 hover:text-terracotta"
                >
                  create an account
                </Link>
              </span>
            ) : (
              <span>
                already have one?{' '}
                <Link
                  to={`/login${switchQuery}`}
                  className="text-ink underline underline-offset-4 hover:text-terracotta"
                >
                  sign in
                </Link>
              </span>
            )}
            <Link to="/app/demo" className="text-terracotta hover:underline underline-offset-4">
              sample room
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
