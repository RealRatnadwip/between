import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Copy, Check, LogOut, Disc3 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { formatLocalTimeForZone } from '@/lib/format';
import type { SpaceSummary, SpotifyStatusPayload, UserSummary } from '@/types/between';

const FALLBACK_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Madrid',
  'Asia/Kolkata',
  'Asia/Calcutta',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Australia/Sydney',
  'Pacific/Auckland',
];

function getAvailableTimezones(current: string): string[] {
  let list: string[] = FALLBACK_TIMEZONES;
  try {
    const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] };
    if (typeof intl.supportedValuesOf === 'function') {
      list = intl.supportedValuesOf('timeZone');
    }
  } catch {
    // Use fallback list.
  }
  if (current && !list.includes(current)) {
    return [current, ...list];
  }
  return list;
}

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

  const selfMember = space?.members.find((m) => m.id === user.id);
  const partnerMember = space?.members.find((m) => m.id !== user.id);
  const [partnerNickname, setPartnerNickname] = useState(partnerMember?.nickname || '');
  const [savingNickname, setSavingNickname] = useState(false);
  const [nicknameNotice, setNicknameNotice] = useState<string | null>(null);
  const [spotifyStatus, setSpotifyStatus] = useState<SpotifyStatusPayload | null>(null);
  const [spotifyNotice, setSpotifyNotice] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  const [confirmLeaveRoom, setConfirmLeaveRoom] = useState(false);
  const [leavingRoom, setLeavingRoom] = useState(false);

  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState(false);
  const [deletingRoom, setDeletingRoom] = useState(false);

  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [dangerError, setDangerError] = useState<string | null>(null);

  const [timezone, setTimezone] = useState(user.timezone || 'UTC');
  const [savingTimezone, setSavingTimezone] = useState(false);
  const [timezoneNotice, setTimezoneNotice] = useState<string | null>(null);
  const timezoneOptions = useMemo(() => getAvailableTimezones(timezone), [timezone]);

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

  async function handleSavePartnerNickname(e: FormEvent) {
    e.preventDefault();
    if (!partnerMember) return;
    setSavingNickname(true);
    setNicknameNotice(null);
    try {
      const cleaned = partnerNickname.trim();
      await api.setPartnerNickname(cleaned.length > 0 ? cleaned : null);
      await onSpaceUpdated?.();
      setNicknameNotice(cleaned ? 'Nickname saved.' : 'Cleared — using main name.');
      setTimeout(() => setNicknameNotice(null), 2200);
    } catch (err) {
      setNicknameNotice(err instanceof Error ? err.message : 'Could not save nickname.');
    } finally {
      setSavingNickname(false);
    }
  }

  async function handleSpotifyDisconnect() {
    setDisconnecting(true);
    setSpotifyNotice(null);
    try {
      await api.spotifyDisconnect();
      const next = await api.spotifyStatus();
      setSpotifyStatus(next);
      setSpotifyNotice('Spotify unlinked.');
      await onSpaceUpdated?.();
    } catch (err) {
      setSpotifyNotice(err instanceof Error ? err.message : 'Could not unlink Spotify.');
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleSaveTimezone(e: FormEvent) {
    e.preventDefault();
    setSavingTimezone(true);
    setTimezoneNotice(null);
    try {
      await api.updateTimezone(timezone);
      await onSpaceUpdated?.();
      setTimezoneNotice('Timezone updated.');
      setTimeout(() => setTimezoneNotice(null), 2000);
    } catch (err) {
      setTimezoneNotice(err instanceof Error ? err.message : 'Could not update timezone.');
    } finally {
      setSavingTimezone(false);
    }
  }

  async function handleLeaveRoom() {
    setDangerError(null);
    setLeavingRoom(true);
    try {
      await api.leaveSpace();
      setConfirmLeaveRoom(false);
      await onSpaceUpdated?.();
    } catch (err) {
      setDangerError(err instanceof Error ? err.message : 'Could not leave this room.');
    } finally {
      setLeavingRoom(false);
    }
  }

  async function handleDeleteRoom() {
    setDangerError(null);
    setDeletingRoom(true);
    try {
      await api.deleteSpace();
      setConfirmDeleteRoom(false);
      await onSpaceUpdated?.();
    } catch (err) {
      setDangerError(err instanceof Error ? err.message : 'Could not delete this room.');
    } finally {
      setDeletingRoom(false);
    }
  }

  async function handleDeleteAccount(e: FormEvent) {
    e.preventDefault();
    if (!deletePassword) {
      setDangerError('Enter your password to delete your account.');
      return;
    }
    setDangerError(null);
    setDeletingAccount(true);
    try {
      await api.deleteAccount(deletePassword);
      await onLogout();
    } catch (err) {
      setDangerError(err instanceof Error ? err.message : 'Could not delete your account.');
      setDeletingAccount(false);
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

        {spotifyNotice && (
          <p className="text-xs text-ink-soft bg-paper-soft px-3 py-2 border border-line">
            {spotifyNotice}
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
                  className="btn-soft !py-1.5 !px-3.5 !text-xs hover:!border-rust hover:!text-rust"
                >
                  {disconnecting ? 'Unlinking...' : 'Unlink Spotify'}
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
                <span className="text-ink">
                  {m.nickname ? (
                    <>
                      {m.nickname}{' '}
                      <span className="text-xs text-ink-faint">({m.displayName})</span>
                    </>
                  ) : (
                    m.displayName
                  )}
                </span>
                <span className="text-xs text-ink-faint font-mono">{m.timezone || 'UTC'}</span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-line/70 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-medium text-ink">Nicknames</h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Only your partner can set or change your nickname. Leave blank to use main name.
              </p>
            </div>

            <div className="text-xs text-ink-soft py-2 px-3 bg-paper-soft/70 border border-line">
              Your nickname (set by {partnerMember ? partnerMember.displayName : 'your partner'}):{' '}
              <strong className="text-ink font-medium">
                {selfMember?.nickname || `${user.displayName} (none yet)`}
              </strong>
            </div>

            {partnerMember ? (
              <form onSubmit={handleSavePartnerNickname} className="space-y-2.5">
                <label htmlFor="partner-nickname" className="block text-xs text-ink-muted">
                  Nickname for {partnerMember.displayName}
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="partner-nickname"
                    type="text"
                    maxLength={40}
                    value={partnerNickname}
                    onChange={(e) => setPartnerNickname(e.target.value)}
                    placeholder={partnerMember.displayName}
                    className="field-quiet flex-1"
                  />
                  <button type="submit" disabled={savingNickname} className="btn-soft shrink-0">
                    {savingNickname ? 'Saving...' : 'Save nickname'}
                  </button>
                </div>
                {nicknameNotice && (
                  <p className="text-xs text-ink-muted">{nicknameNotice}</p>
                )}
              </form>
            ) : (
              <p className="text-xs text-ink-faint">
                Once your partner joins, you can give them a nickname here.
              </p>
            )}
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

      <section className="pt-6 border-t border-line space-y-5">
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
        </div>

        <form onSubmit={handleSaveTimezone} className="space-y-2.5 max-w-md">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="account-timezone" className="text-xs text-ink-muted">
              Timezone ({formatLocalTimeForZone(timezone)})
            </label>
            <button
              type="button"
              onClick={() => {
                const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
                if (detected) setTimezone(detected);
              }}
              className="text-xs text-ink-muted underline underline-offset-4 hover:text-ink cursor-pointer"
            >
              Use this device
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              id="account-timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="field-quiet flex-1 text-sm"
            >
              {timezoneOptions.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <button type="submit" disabled={savingTimezone} className="btn-soft shrink-0">
              {savingTimezone ? 'Saving...' : 'Save'}
            </button>
          </div>
          {timezoneNotice && <p className="text-xs text-ink-muted">{timezoneNotice}</p>}
        </form>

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

      {/* Danger zone: Delete room & Delete account */}
      <section className="pt-6 border-t border-line space-y-6">
        <div className="space-y-1">
          <h2 className="text-base font-medium text-rust">Leave or delete</h2>
          <p className="text-xs text-ink-muted leading-relaxed">
            These actions are permanent and cannot be undone.
          </p>
        </div>

        {dangerError && (
          <p role="alert" className="text-xs text-rust bg-rust-wash px-3 py-2 border border-rust/25">
            {dangerError}
          </p>
        )}

        {space && (
          <div className="py-4 border-y border-line space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-ink">Leave room</p>
                  <p className="text-xs text-ink-muted">
                    Removes you from &ldquo;{space.name}&rdquo;. If no one else is left inside,
                    the room and its media are automatically deleted.
                  </p>
                </div>
                {!confirmLeaveRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmLeaveRoom(true);
                      setConfirmDeleteRoom(false);
                      setDangerError(null);
                    }}
                    className="btn-soft !py-1.5 !px-3.5 !text-xs shrink-0"
                  >
                    Leave room
                  </button>
                )}
              </div>

              {confirmLeaveRoom && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={leavingRoom}
                    onClick={handleLeaveRoom}
                    className="btn-warm !py-1.5 !px-4 !text-xs"
                  >
                    {leavingRoom ? 'Leaving...' : 'Yes, leave room'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmLeaveRoom(false)}
                    className="text-xs text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-line/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-ink">Delete room</p>
                  <p className="text-xs text-ink-muted">
                    Deletes &ldquo;{space.name}&rdquo; along with all shared moments, photos,
                    diary entries, letters, and keepsakes for both members.
                  </p>
                </div>
                {!confirmDeleteRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteRoom(true);
                      setConfirmLeaveRoom(false);
                      setDangerError(null);
                    }}
                    className="btn-soft !py-1.5 !px-3.5 !text-xs hover:!border-rust hover:!text-rust shrink-0"
                  >
                    Delete room
                  </button>
                )}
              </div>

              {confirmDeleteRoom && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={deletingRoom}
                    onClick={handleDeleteRoom}
                    className="bg-rust text-paper text-xs px-4 py-1.5 rounded-[3px] hover:bg-ink transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {deletingRoom ? 'Deleting room...' : 'Yes, delete room permanently'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteRoom(false)}
                    className="text-xs text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-ink">Delete account</p>
              <p className="text-xs text-ink-muted">
                Removes your login, Spotify link, and authored moments. If you are the last member
                in the room, the room and its media are removed too.
              </p>
            </div>
            {!confirmDeleteAccount && (
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteAccount(true);
                  setDangerError(null);
                }}
                className="btn-soft !py-1.5 !px-3.5 !text-xs hover:!border-rust hover:!text-rust shrink-0"
              >
                Delete account
              </button>
            )}
          </div>

          {confirmDeleteAccount && (
            <form onSubmit={handleDeleteAccount} className="space-y-3 pt-1 max-w-sm">
              <label htmlFor="delete-account-pw" className="block text-xs text-ink-muted">
                Confirm with your password
              </label>
              <input
                id="delete-account-pw"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Your password"
                className="field-quiet !py-2 !text-sm"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={deletingAccount}
                  className="bg-rust text-paper text-xs px-4 py-1.5 rounded-[3px] hover:bg-ink transition-colors cursor-pointer disabled:opacity-50"
                >
                  {deletingAccount ? 'Deleting...' : 'Delete my account'}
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
      </section>
    </div>
  );
}
