import { useState } from 'react';
import { Copy, Check, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SpaceSummary, UserSummary } from '@/types/between';

interface SettingsViewProps {
  user: UserSummary;
  space: SpaceSummary | null;
  onLogout: () => Promise<void>;
}

export function SettingsView({ user, space, onLogout }: SettingsViewProps) {
  const [copied, setCopied] = useState(false);

  function copyCode() {
    if (!space) return;
    navigator.clipboard?.writeText(space.inviteCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="space-y-8 animate-settle max-w-2xl">
      <header className="pb-6 border-b border-line">
        <p className="stamp-label mb-2">account &amp; space</p>
        <h1 className="editorial-heading text-[38px] sm:text-[46px] text-ink lowercase">
          settings
        </h1>
      </header>

      <section className="paper-card p-6 space-y-4">
        <p className="stamp-label text-sage">your identity</p>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs text-ink-muted block">display name</span>
            <span className="font-medium text-ink">{user.displayName}</span>
          </div>
          {user.email && (
            <div>
              <span className="text-xs text-ink-muted block">email</span>
              <span className="font-medium text-ink">{user.email}</span>
            </div>
          )}
          <div>
            <span className="text-xs text-ink-muted block">timezone</span>
            <span className="text-ink-soft">{user.timezone}</span>
          </div>
        </div>
      </section>

      {space && (
        <section className="paper-card p-6 space-y-4">
          <p className="stamp-label text-terracotta">shared space</p>
          <h2 className="font-serif text-[28px] text-ink leading-tight">{space.name}</h2>
          <div className="flex flex-wrap items-center gap-3 p-3.5 bg-paper-soft border border-line">
            <div className="flex-1 min-w-0">
              <span className="stamp-label text-[10px] block">private invite code</span>
              <span className="font-mono text-base tracking-[0.14em] text-ink">
                {space.inviteCode}
              </span>
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 border border-line-strong bg-paper-warm px-3 py-1.5 text-xs hover:border-terracotta transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-sage" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'copied' : 'copy code'}</span>
            </button>
          </div>
          <div className="pt-2 space-y-1.5 text-xs text-ink-soft">
            <p className="font-medium text-ink">members ({space.memberCount}/2)</p>
            <ul className="space-y-1">
              {space.members.map((m) => (
                <li key={m.id} className="flex items-center justify-between border-b border-line/60 py-1.5">
                  <span>{m.displayName}</span>
                  <span className="stamp-label text-[10px]">{m.role}</span>
                </li>
              ))}
            </ul>
            {space.memberCount < 2 && (
              <p className="pt-2 text-ink-muted">
                share the invite code above with your partner so they can join from their own
                account. spaces are strictly limited to two people.
              </p>
            )}
          </div>
        </section>
      )}

      <section className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <Link to="/landing" className="text-xs text-ink-muted hover:text-ink underline underline-offset-4">
          back to public landing page
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 border border-line-strong bg-paper-warm px-4 py-2 text-xs text-ink hover:border-terracotta hover:text-terracotta transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          sign out
        </button>
      </section>
    </div>
  );
}
