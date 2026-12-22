import { useEffect, useState, type FormEvent } from 'react';
import { Copy, Check, LogOut, Disc3 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import type { SpaceSummary, SpotifyStatusPayload, UserSummary } from '@/types/between';

interface SettingsViewProps {
  user: UserSummary;
  space: SpaceSummary | null;
  onSpaceUpdated?: () => Promise<void> | void;
  onLogout: () => Promise<void>;
}

export function SettingsView({ user, space, onSpaceUpdated, onLogout }: SettingsViewProps) {
  const [searchParams] = useSearchParams();
  const spotifyQuery = searchParams.get('spotify');

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedRedirect, setCopiedRedirect] = useState(false);
  const [roomName, setRoomName] = useState(space?.name || 'our little space');
  const [savingName, setSavingName] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [spotifyStatus, setSpotifyStatus] = useState<SpotifyStatusPayload | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  const inviteUrl =
    space && typeof window !== 'undefined'
      ? `${window.location.origin}/join/${space.inviteCode}`
      : space
      ? `/join/${space.inviteCode}`
      : '';

  useEffect(() => {
    let active = true;
    api
      .spotifyStatus()
      .then((res) => {
        if (active) setSpotifyStatus(res);
      })
      .catch(() => {
        // Ignore gracefully if unavailable
      });
    return () => {
      active = false;
    };
  }, [spotifyQuery]);

  function copyText(value: string, setter: (v: boolean) => void) {
    if (!value) return;
    navigator.clipboard?.writeText(value).then(() => {
      setter(true);
      setTimeout(() => setter(false), 1800);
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
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSavingName(false);
    }
  }

  async function handleSpotifyDisconnect() {
    setDisconnecting(true);
    try {
      await api.spotifyDisconnect();
      const next = await api.spotifyStatus();
      setSpotifyStatus(next);
      await onSpaceUpdated?.();
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="space-y-12 animate-settle max-w-2xl">
      <header className="space-y-1.5">
        <h1 className="editorial-heading text-[40px] text-ink">Room &amp; account</h1>
        <p className="text-sm text-ink-muted">
          Invite your person, connect Spotify, or rename this space.
        </p>
      </header>

      <section className="pt-6 border-t border-line space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-medium text-ink inline-flex items-center gap-2">
            <Disc3 className="w-4 h-4 stroke-[1.5]" />
            Spotify
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            Show your partner what you are playing right now, or the last song you listened to.
            Only read-only playback history is requested.
          </p>
        </div>

        {spotifyQuery === 'connected' && (
          <p className="text-xs text-sage bg-sage-wash px-3 py-2 border border-sage/20">
            Spotify connected. Your room will now quietly show your current or last track.
          </p>
        )}
        {spotifyQuery === 'not_configured' && (
          <p className="text-xs text-rust bg-rust-wash px-3 py-2 border border-rust/20">
            Set <code>SPOTIFY_CLIENT_ID</code> and <code>SPOTIFY_CLIENT_SECRET</code> in your server
            environment first.
          </p>
        )}
        {spotifyQuery === 'error' && (
          <p className="text-xs text-rust bg-rust-wash px-3 py-2 border border-rust/20">
            Spotify login did not complete. Check that the Redirect URI matches your Spotify
            Developer Dashboard exactly.
          </p>
        )}

        {spotifyStatus && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-line text-sm">
              <span className="text-ink-soft">
                Your account:{' '}
                <strong className="font-medium text-ink">
                  {spotifyStatus.selfConnected ? 'connected' : 'not connected'}
                </strong>
                {' · '}
                Partner:{' '}
                <strong className="font-medium text-ink">
                  {spotifyStatus.partnerConnected ? 'connected' : 'not connected'}
                </strong>
              </span>

              {spotifyStatus.selfConnected ? (
                <button
                  type="button"
                  disabled={disconnecting}
                  onClick={handleSpotifyDisconnect}
                  className="btn-soft !py-1.5 !px-3.5 !text-xs"
                >
                  {disconnecting ? 'disconnecting...' : 'Disconnect'}
                </button>
              ) : spotifyStatus.configured ? (
                <a href="/api/spotify/connect" className="btn-warm !py-1.5 !px-4 !text-xs">
                  Connect Spotify
                </a>
              ) : (
                <span className="text-xs text-ink-faint">server env vars needed</span>
              )}
            </div>

            {!spotifyStatus.configured && (
              <div className="text-xs text-ink-muted space-y-2 pt-1">
                <p>
                  In the Spotify Developer Dashboard, add this exact Redirect URI and configure{' '}
                  <code>SPOTIFY_CLIENT_ID</code> + <code>SPOTIFY_CLIENT_SECRET</code> on the
                  server:
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-paper-soft border border-line px-2.5 py-1.5 text-[11px] text-ink break-all">
                    {spotifyStatus.redirectUri}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(spotifyStatus.redirectUri, setCopiedRedirect)}
                    className="btn-soft !py-1 !px-2.5 !text-[11px] shrink-0"
                  >
                    {copiedRedirect ? 'copied' : 'copy'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {space && (
        <section className="pt-6 border-t border-line space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium text-ink">Invite your person</h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Send this link. Once they sign up or sign in, both of you stay inside this exact room.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <code className="flex-1 text-xs bg-paper-warm border border-line px-3 py-2.5 text-ink break-all">
              {inviteUrl}
            </code>
            <button
              type="button"
              onClick={() => copyText(inviteUrl, setCopiedLink)}
              className="btn-warm !py-2 !text-xs shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied' : 'Copy link'}
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>
              Code: <strong className="font-mono text-ink">{space.inviteCode}</strong>
            </span>
            <button
              type="button"
              onClick={() => copyText(space.inviteCode, setCopiedCode)}
              className="underline underline-offset-4 hover:text-ink cursor-pointer"
            >
              {copiedCode ? 'copied code' : 'copy code'}
            </button>
          </div>

          <div className="pt-2 space-y-1.5 text-sm">
            <p className="text-xs text-ink-faint">Members ({space.memberCount}/2)</p>
            {space.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between py-2 border-b border-line/70"
              >
                <span className="text-ink">{m.displayName}</span>
                <span className="text-xs text-ink-faint font-mono">{m.timezone || 'UTC'}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleRename} className="pt-3 space-y-2.5">
            <label htmlFor="room-name" className="block text-xs text-ink-muted">
              Room name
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
                {savedNotice ? 'Saved' : savingName ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="pt-6 border-t border-line space-y-4">
        <div className="flex flex-wrap gap-8 text-sm">
          <div>
            <p className="text-xs text-ink-faint">Name</p>
            <p className="text-ink">{user.displayName}</p>
          </div>
          {user.email && (
            <div>
              <p className="text-xs text-ink-faint">Email</p>
              <p className="text-ink">{user.email}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-ink-faint">Timezone</p>
            <p className="text-ink-soft font-mono text-xs mt-0.5">{user.timezone}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
          <Link
            to="/landing"
            className="text-xs text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Back to landing page
          </Link>
          <button type="button" onClick={onLogout} className="btn-soft !text-xs">
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </section>
    </div>
  );
}
