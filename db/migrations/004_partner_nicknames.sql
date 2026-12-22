-- Partner-given nicknames: stored on the recipient's space_members row.
-- A member can only edit or clear their PARTNER's nickname, never their own.
ALTER TABLE space_members
  ADD COLUMN IF NOT EXISTS nickname TEXT
  CHECK (nickname IS NULL OR char_length(nickname) BETWEEN 1 AND 40);
