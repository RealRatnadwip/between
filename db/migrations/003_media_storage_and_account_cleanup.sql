-- 1. Allow deleting a user who originally created a space without blocking on FK constraint.
ALTER TABLE spaces
  ALTER COLUMN created_by DROP NOT NULL;

ALTER TABLE spaces
  DROP CONSTRAINT IF EXISTS spaces_created_by_fkey;

ALTER TABLE spaces
  ADD CONSTRAINT spaces_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

-- 2. Private Neon PostgreSQL media storage (capped at 2 MB per resized image).
CREATE TABLE IF NOT EXISTS media_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id UUID NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 2097152),
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_files_space ON media_files(space_id, created_at DESC);
