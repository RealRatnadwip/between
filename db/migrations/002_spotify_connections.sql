-- Spotify account connection & cached listening snapshot per user.
-- Tokens are encrypted server-side (AES-256-GCM) before storage and never returned to the browser.

CREATE TABLE IF NOT EXISTS spotify_connections (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  spotify_user_id TEXT,
  display_name TEXT,
  access_token_enc TEXT NOT NULL,
  refresh_token_enc TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  scope TEXT,
  last_track_title TEXT,
  last_track_artist TEXT,
  last_track_album TEXT,
  last_track_art_url TEXT,
  last_track_url TEXT,
  last_is_playing BOOLEAN NOT NULL DEFAULT FALSE,
  last_played_at TIMESTAMPTZ,
  last_progress_ms INTEGER,
  last_duration_ms INTEGER,
  synced_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
