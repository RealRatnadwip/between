import crypto from 'node:crypto';
import type { NeonQueryFunction } from '@neondatabase/serverless';
import { parseCookie } from './auth.js';

export const SPOTIFY_STATE_COOKIE = 'between_spotify_state';
const SPOTIFY_SCOPES = 'user-read-currently-playing user-read-recently-played';
const SYNC_COOLDOWN_MS = 20_000;

export function isSpotifyConfigured(): boolean {
  return Boolean(
    process.env.SPOTIFY_CLIENT_ID?.trim() && process.env.SPOTIFY_CLIENT_SECRET?.trim()
  );
}

export function getSpotifyRedirectUri(request: Request): string {
  const configured = process.env.SPOTIFY_REDIRECT_URI?.trim();
  if (configured) return configured;
  const origin = new URL(request.url).origin;
  return `${origin}/api/spotify/callback`;
}

function getEncryptionKey(): Buffer {
  const rawSecret =
    process.env.SPOTIFY_TOKEN_KEY?.trim() || process.env.SPOTIFY_CLIENT_SECRET?.trim() || '';
  return crypto.createHash('sha256').update(`between-spotify-v1:${rawSecret}`).digest();
}

export function encryptToken(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptToken(payload: string): string {
  const parts = payload.split('.');
  if (parts.length !== 3) throw new Error('Invalid encrypted token format.');
  const [ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivB64, 'base64url')
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function buildSpotifyStateCookie(state: string, request: Request): string {
  const isHttps =
    request.url.startsWith('https://') ||
    (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim() === 'https';
  const attrs = [
    `${SPOTIFY_STATE_COOKIE}=${encodeURIComponent(state)}`,
    'Path=/api/spotify',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=600',
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function buildClearSpotifyStateCookie(request: Request): string {
  const isHttps =
    request.url.startsWith('https://') ||
    (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim() === 'https';
  const attrs = [
    `${SPOTIFY_STATE_COOKIE}=`,
    'Path=/api/spotify',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function buildAuthorizeUrl(request: Request, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.SPOTIFY_CLIENT_ID!.trim(),
    response_type: 'code',
    redirect_uri: getSpotifyRedirectUri(request),
    scope: SPOTIFY_SCOPES,
    state,
    show_dialog: 'true',
  });
  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export function verifySpotifyState(request: Request, queryState: string | null): boolean {
  if (!queryState) return false;
  const cookieState = parseCookie(request.headers.get('cookie'), SPOTIFY_STATE_COOKIE);
  if (!cookieState) return false;
  const a = Buffer.from(cookieState);
  const b = Buffer.from(queryState);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
}

function getBasicAuthHeader(): string {
  const id = process.env.SPOTIFY_CLIENT_ID!.trim();
  const secret = process.env.SPOTIFY_CLIENT_SECRET!.trim();
  return `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`;
}

export async function exchangeCodeForTokens(
  request: Request,
  code: string
): Promise<TokenResponse> {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: getBasicAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getSpotifyRedirectUri(request),
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Spotify token exchange failed (${res.status}): ${errText.slice(0, 140)}`);
  }
  return (await res.json()) as TokenResponse;
}

async function refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: getBasicAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });
  if (!res.ok) {
    throw new Error(`Spotify token refresh failed (${res.status})`);
  }
  return (await res.json()) as TokenResponse;
}

export async function fetchSpotifyProfile(accessToken: string): Promise<{
  id: string | null;
  displayName: string | null;
}> {
  const res = await fetch('https://api.spotify.com/v1/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return { id: null, displayName: null };
  const data = (await res.json()) as { id?: string; display_name?: string };
  return {
    id: data.id || null,
    displayName: data.display_name || null,
  };
}

export interface SpotifyTrackSnapshot {
  connected: boolean;
  displayName: string | null;
  isPlaying: boolean;
  title: string | null;
  artist: string | null;
  album: string | null;
  albumArtUrl: string | null;
  trackUrl: string | null;
  playedAt: string | null;
  progressMs: number | null;
  durationMs: number | null;
}

interface SpotifyTrackObject {
  name?: string;
  artists?: Array<{ name?: string }>;
  album?: { name?: string; images?: Array<{ url?: string }> };
  external_urls?: { spotify?: string };
  duration_ms?: number;
}

function mapTrack(item: SpotifyTrackObject) {
  const artists = (item.artists || [])
    .map((a) => a.name)
    .filter(Boolean)
    .join(', ');
  const images = item.album?.images || [];
  // Prefer medium square art (~300px) when available.
  const art = images[1]?.url || images[0]?.url || null;
  return {
    title: item.name || null,
    artist: artists || null,
    album: item.album?.name || null,
    albumArtUrl: art,
    trackUrl: item.external_urls?.spotify || null,
    durationMs: typeof item.duration_ms === 'number' ? item.duration_ms : null,
  };
}

async function fetchLiveTrackFromSpotify(accessToken: string) {
  // 1. Check currently playing track.
  const currentRes = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (currentRes.status === 200) {
    const data = (await currentRes.json()) as {
      is_playing?: boolean;
      progress_ms?: number;
      item?: SpotifyTrackObject | null;
    };
    if (data.item) {
      const mapped = mapTrack(data.item);
      return {
        ...mapped,
        isPlaying: Boolean(data.is_playing),
        playedAt: new Date().toISOString(),
        progressMs: typeof data.progress_ms === 'number' ? data.progress_ms : null,
      };
    }
  } else if (currentRes.status !== 204) {
    const errText = await currentRes.text().catch(() => '');
    console.warn(
      `[between-spotify] currently-playing HTTP ${currentRes.status}: ${errText.slice(0, 140)}`
    );
  }

  // 2. Fallback to most recently played track.
  const recentRes = await fetch(
    'https://api.spotify.com/v1/me/player/recently-played?limit=1',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (recentRes.status === 200) {
    const data = (await recentRes.json()) as {
      items?: Array<{ played_at?: string; track?: SpotifyTrackObject }>;
    };
    const first = data.items?.[0];
    if (first?.track) {
      const mapped = mapTrack(first.track);
      return {
        ...mapped,
        isPlaying: false,
        playedAt: first.played_at || null,
        progressMs: null,
      };
    }
  } else {
    const errText = await recentRes.text().catch(() => '');
    console.warn(
      `[between-spotify] recently-played HTTP ${recentRes.status}: ${errText.slice(0, 140)}`
    );
  }

  return null;
}

export async function saveInitialSpotifyConnection(
  sql: NeonQueryFunction<false, false>,
  userId: string,
  tokens: TokenResponse,
  profile: { id: string | null; displayName: string | null }
): Promise<void> {
  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
  const track = await fetchLiveTrackFromSpotify(tokens.access_token).catch(() => null);
  const accessEnc = encryptToken(tokens.access_token);
  const refreshEnc = encryptToken(tokens.refresh_token || '');

  await sql`
    INSERT INTO spotify_connections (
      user_id, spotify_user_id, display_name,
      access_token_enc, refresh_token_enc, expires_at, scope,
      last_track_title, last_track_artist, last_track_album,
      last_track_art_url, last_track_url, last_is_playing,
      last_played_at, last_progress_ms, last_duration_ms, synced_at, updated_at
    )
    VALUES (
      ${userId}, ${profile.id}, ${profile.displayName},
      ${accessEnc}, ${refreshEnc}, ${expiresAt}, ${tokens.scope || SPOTIFY_SCOPES},
      ${track?.title || null}, ${track?.artist || null}, ${track?.album || null},
      ${track?.albumArtUrl || null}, ${track?.trackUrl || null}, ${track?.isPlaying || false},
      ${track?.playedAt || null}, ${track?.progressMs ?? null}, ${track?.durationMs ?? null},
      NOW(), NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      spotify_user_id = EXCLUDED.spotify_user_id,
      display_name = EXCLUDED.display_name,
      access_token_enc = EXCLUDED.access_token_enc,
      refresh_token_enc = CASE
        WHEN ${Boolean(tokens.refresh_token)} THEN EXCLUDED.refresh_token_enc
        ELSE spotify_connections.refresh_token_enc
      END,
      expires_at = EXCLUDED.expires_at,
      scope = EXCLUDED.scope,
      last_track_title = EXCLUDED.last_track_title,
      last_track_artist = EXCLUDED.last_track_artist,
      last_track_album = EXCLUDED.last_track_album,
      last_track_art_url = EXCLUDED.last_track_art_url,
      last_track_url = EXCLUDED.last_track_url,
      last_is_playing = EXCLUDED.last_is_playing,
      last_played_at = EXCLUDED.last_played_at,
      last_progress_ms = EXCLUDED.last_progress_ms,
      last_duration_ms = EXCLUDED.last_duration_ms,
      synced_at = NOW(),
      updated_at = NOW()
  `;
}

export async function getUserListeningSnapshot(
  sql: NeonQueryFunction<false, false>,
  userId: string
): Promise<SpotifyTrackSnapshot> {
  const rows = await sql`
    SELECT * FROM spotify_connections WHERE user_id = ${userId} LIMIT 1
  `;
  if (rows.length === 0) {
    return {
      connected: false,
      displayName: null,
      isPlaying: false,
      title: null,
      artist: null,
      album: null,
      albumArtUrl: null,
      trackUrl: null,
      playedAt: null,
      progressMs: null,
      durationMs: null,
    };
  }

  const row = rows[0];
  const syncedMs = row.synced_at ? new Date(String(row.synced_at)).getTime() : 0;
  const shouldRefreshFromSpotify =
    isSpotifyConfigured() && Date.now() - syncedMs > SYNC_COOLDOWN_MS;

  if (!shouldRefreshFromSpotify) {
    return {
      connected: true,
      displayName: row.display_name ? String(row.display_name) : null,
      isPlaying: Boolean(row.last_is_playing),
      title: row.last_track_title ? String(row.last_track_title) : null,
      artist: row.last_track_artist ? String(row.last_track_artist) : null,
      album: row.last_track_album ? String(row.last_track_album) : null,
      albumArtUrl: row.last_track_art_url ? String(row.last_track_art_url) : null,
      trackUrl: row.last_track_url ? String(row.last_track_url) : null,
      playedAt: row.last_played_at ? new Date(String(row.last_played_at)).toISOString() : null,
      progressMs: typeof row.last_progress_ms === 'number' ? row.last_progress_ms : null,
      durationMs: typeof row.last_duration_ms === 'number' ? row.last_duration_ms : null,
    };
  }

  try {
    let accessToken = decryptToken(String(row.access_token_enc));
    let nextAccessEnc = String(row.access_token_enc);
    let nextRefreshEnc = String(row.refresh_token_enc);
    let nextExpiresAt = new Date(String(row.expires_at)).toISOString();

    const expiresMs = new Date(String(row.expires_at)).getTime();
    if (Date.now() + 60_000 >= expiresMs) {
      const refreshToken = decryptToken(String(row.refresh_token_enc));
      const refreshed = await refreshAccessToken(refreshToken);
      accessToken = refreshed.access_token;
      nextAccessEnc = encryptToken(refreshed.access_token);
      if (refreshed.refresh_token) {
        nextRefreshEnc = encryptToken(refreshed.refresh_token);
      }
      nextExpiresAt = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();
    }

    const track = await fetchLiveTrackFromSpotify(accessToken);
    if (track) {
      await sql`
        UPDATE spotify_connections
        SET access_token_enc = ${nextAccessEnc},
            refresh_token_enc = ${nextRefreshEnc},
            expires_at = ${nextExpiresAt},
            last_track_title = ${track.title},
            last_track_artist = ${track.artist},
            last_track_album = ${track.album},
            last_track_art_url = ${track.albumArtUrl},
            last_track_url = ${track.trackUrl},
            last_is_playing = ${track.isPlaying},
            last_played_at = ${track.playedAt},
            last_progress_ms = ${track.progressMs},
            last_duration_ms = ${track.durationMs},
            synced_at = NOW(),
            updated_at = NOW()
        WHERE user_id = ${userId}
      `;
      return {
        connected: true,
        displayName: row.display_name ? String(row.display_name) : null,
        ...track,
      };
    }

    await sql`
      UPDATE spotify_connections
      SET access_token_enc = ${nextAccessEnc},
          refresh_token_enc = ${nextRefreshEnc},
          expires_at = ${nextExpiresAt},
          last_is_playing = FALSE,
          synced_at = NOW(),
          updated_at = NOW()
      WHERE user_id = ${userId}
    `;
  } catch (err) {
    console.warn('[between-spotify-sync]', err instanceof Error ? err.message : err);
  }

  // Gracefully return last cached snapshot on transient Spotify API hiccup.
  return {
    connected: true,
    displayName: row.display_name ? String(row.display_name) : null,
    isPlaying: false,
    title: row.last_track_title ? String(row.last_track_title) : null,
    artist: row.last_track_artist ? String(row.last_track_artist) : null,
    album: row.last_track_album ? String(row.last_track_album) : null,
    albumArtUrl: row.last_track_art_url ? String(row.last_track_art_url) : null,
    trackUrl: row.last_track_url ? String(row.last_track_url) : null,
    playedAt: row.last_played_at ? new Date(String(row.last_played_at)).toISOString() : null,
    progressMs: typeof row.last_progress_ms === 'number' ? row.last_progress_ms : null,
    durationMs: typeof row.last_duration_ms === 'number' ? row.last_duration_ms : null,
  };
}
