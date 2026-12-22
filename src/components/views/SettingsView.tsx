import { useState, type FormEvent } from 'react';
import { Copy, Check, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import type { SpaceSummary, UserSummary } from '@/types/between';

interface SettingsViewProps {
  user: UserSummary;
  space: SpaceSummary | null;
  onSpaceUpdated?: () => Promise<void> | void;
  onLogout: () => Promise<void>;
}

export function SettingsView({ user, space, onSpaceUpdated, onLogout }: SettingsViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [roomName, setRoomName] = useState(space?.name || 'our little space');
  const [savingName, setSavingName] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const inviteUrl =
    space && typeof window !== 'undefined'
      ? `${window.location.origin}/join/${space.inviteCode}`
      : space
      ? `/join/${space.inviteCode}`
      : '';

  function copyLink() {
    if (!inviteUrl) return;
    navigator.clipboard?.writeText(inviteUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  }

  function copyCode() {
    if (!space) return;
    navigator.clipboard?.writeText(space.inviteCode).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    });
  }

  async function handleRename(e: FormEvent) {
    e.preventDefault();
    if (!space || !roomName.trim()) return;
    setSavingName(true);
    setSavedNotice(false);
    try {
      await api.renameSpace(roomName.trim());
      await onSpaceUpdated?.();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSavingName(false);
    }
  }

  return (
    <div className="space-y-8 animate-settle max-w-2xl mx-auto">
      <header className="text-center space-y-1.5">
        <p className="font-serif italic text-[19px] text-terracotta">our room</p>
        <h1 className="editorial-heading text-[40px] sm:text-[48px] text-ink lowercase">
          quiet settings
        </h1>
      </header>

      {space && (
        <section className="tracing-sheet p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h2 className="font-serif text-[28px] text-ink leading-tight">
              invite your person
            </h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              send them this private link. once they open it and sign in, they walk straight into
              this room and stay paired with you every time they return.
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-paper border border-line flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="font-mono text-xs text-ink break-all flex-1">{inviteUrl}</span>
              <button type="button" onClick={copyLink} className="btn-warm !py-2 !px-4 !text-xs shrink-0">
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'link copied' : 'copy link'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-paper-soft/70 text-xs">
              <span className="text-ink-muted">
                room code: <strong className="font-mono text-ink ml-1">{space.inviteCode}</strong>
              </span>
              <button
                type="button"
                onClick={copyCode}
                className="text-ink-soft hover:text-terracotta inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-sage" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'copied' : 'copy code'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <p className="text-xs text-ink-muted">people in this room ({space.memberCount}/2)</p>
            <div className="space-y-2">
              {space.members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-paper-warm border border-line/75 text-sm"
                >
                  <span className="text-ink">{m.displayName}</span>
                  <span className="text-xs text-ink-muted">{m.timezone || 'UTC'}</span>
                </div>
              ))}
              {space.memberCount < 2 && (
                <p className="text-xs text-ink-muted italic px-2 pt-1">
                  waiting for your partner to step inside.
                </p>
              )}
            </div>
          </div>

          <form onSubmit={handleRename} className="pt-4 border-t border-line/70 space-y-3">
            <label htmlFor="room-name" className="block text-xs text-ink-muted">
              name of your room
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="room-name"
                type="text"
                maxLength={80}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="field-quiet flex-1"
              />
              <button type="submit" disabled={savingName} className="btn-soft shrink-0">
                {savedNotice ? 'saved' : savingName ? 'saving...' : 'save name'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="paper-card p-6 sm:p-7 space-y-3 text-sm">
        <p className="font-serif italic text-[18px] text-sage">you</p>
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="text-xs text-ink-muted">name</p>
            <p className="text-ink font-medium">{user.displayName}</p>
          </div>
          {user.email && (
            <div>
              <p className="text-xs text-ink-muted">email</p>
              <p className="text-ink">{user.email}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-ink-muted">timezone</p>
            <p className="text-ink-soft">{user.timezone}</p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <Link to="/landing" className="text-xs text-ink-muted hover:text-ink underline underline-offset-4">
          back to between story
        </Link>
        <button type="button" onClick={onLogout} className="btn-soft !text-xs">
          <LogOut className="w-3.5 h-3.5" />
          sign out
        </button>
      </div>
    </div>
  );
}
