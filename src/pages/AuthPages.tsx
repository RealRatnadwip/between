import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Info } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { api, ApiError } from '@/lib/api';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') || '/app';

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) setDbConfigured(res.databaseConfigured);
      })
      .catch(() => {
        if (active) setDbConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        await api.signup({ email, displayName, password, timezone });
      } else {
        await api.login({ email, password });
      }
      navigate(nextPath.startsWith('/app') ? nextPath : '/app', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach the server right now. You can still explore the demo space.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-paper flex flex-col">
      <header className="px-5 sm:px-8 h-16 flex items-center justify-between max-w-5xl w-full mx-auto">
        <Link to="/">
          <BrandMark />
        </Link>
        <Link to="/app/demo" className="text-sm text-terracotta hover:underline underline-offset-4">
          try demo space →
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md paper-card p-6 sm:p-9 animate-settle">
          <p className="stamp-label mb-2">
            {mode === 'login' ? 'welcome back' : 'start a little universe'}
          </p>
          <h1 className="editorial-heading text-[36px] sm:text-[42px] text-ink lowercase">
            {mode === 'login' ? 'step back inside.' : 'make a space for two.'}
          </h1>
          <p className="mt-2 text-sm text-ink-soft leading-relaxed">
            {mode === 'login'
              ? 'sign in to return to the private space you share.'
              : 'create your account first, then invite your person with a private code.'}
          </p>

          {dbConfigured === false && (
            <div className="mt-5 p-3.5 border border-terracotta/35 bg-terracotta-wash/50 text-xs text-ink leading-relaxed flex gap-2.5">
              <Info className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Live database not connected in this environment.</p>
                <p className="mt-1 text-ink-soft">
                  Accounts require <code>DATABASE_URL</code> (Neon PostgreSQL). You can explore the
                  full interactive experience immediately in{' '}
                  <Link to="/app/demo" className="underline text-terracotta">
                    /app/demo
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="displayName" className="block stamp-label mb-1.5">
                  your name
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="what your partner calls you"
                  className="w-full px-3.5 py-2.5 text-sm bg-paper border border-line-strong text-ink placeholder:text-ink-faint focus:border-terracotta outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block stamp-label mb-1.5">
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
                className="w-full px-3.5 py-2.5 text-sm bg-paper border border-line-strong text-ink placeholder:text-ink-faint focus:border-terracotta outline-none"
              />
            </div>

            <div>
              <label htmlFor="password" className="block stamp-label mb-1.5">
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
                className="w-full px-3.5 py-2.5 text-sm bg-paper border border-line-strong text-ink placeholder:text-ink-faint focus:border-terracotta outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-terracotta bg-terracotta-wash/60 border border-terracotta/30 p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-ink text-paper px-5 py-3 text-sm font-medium hover:bg-terracotta transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>
                {submitting
                  ? mode === 'login'
                    ? 'signing in...'
                    : 'creating account...'
                  : mode === 'login'
                  ? 'enter our space'
                  : 'create account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-line flex items-center justify-between gap-2 text-xs text-ink-soft">
            {mode === 'login' ? (
              <span>
                new here?{' '}
                <Link to="/signup" className="text-ink underline underline-offset-4 hover:text-terracotta">
                  create an account
                </Link>
              </span>
            ) : (
              <span>
                already have one?{' '}
                <Link to="/login" className="text-ink underline underline-offset-4 hover:text-terracotta">
                  sign in
                </Link>
              </span>
            )}
            <Link to="/app/demo" className="text-terracotta hover:underline underline-offset-4">
              sample demo
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
