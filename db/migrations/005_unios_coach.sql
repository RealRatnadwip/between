-- unios: strictly private, per-user AI relationship coach.
-- Raw conversations are NEVER stored in PostgreSQL (and Gemini calls use store: false).
-- Only short personal memory notes saved when the user's "Allow save memory" toggle is ON
-- are kept here, scoped exclusively to user_id (never shared with space_id / partner).

CREATE TABLE IF NOT EXISTS coach_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  default_save_memory BOOLEAN NOT NULL DEFAULT TRUE,
  coaching_tone TEXT NOT NULL DEFAULT 'balanced' CHECK (coaching_tone IN ('warm', 'balanced', 'direct')),
  read_moments BOOLEAN NOT NULL DEFAULT FALSE,
  read_same_moment BOOLEAN NOT NULL DEFAULT FALSE,
  walkthrough_seen BOOLEAN NOT NULL DEFAULT FALSE,
  daily_turns_count INTEGER NOT NULL DEFAULT 0,
  daily_turns_date DATE NOT NULL DEFAULT CURRENT_DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coach_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 240),
  source_tag TEXT NOT NULL DEFAULT 'chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coach_memories_user_created
  ON coach_memories (user_id, created_at DESC);
