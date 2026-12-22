-- Add memory_mode ('off' | 'standard' | 'infinity') and compacted_summary
-- so "till infinity" keeps every detail while auto-compacting older notes
-- into a fast, durable context summary for Gemini.

ALTER TABLE coach_preferences
  ADD COLUMN IF NOT EXISTS memory_mode TEXT NOT NULL DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS compacted_summary TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'coach_preferences_memory_mode_check'
  ) THEN
    ALTER TABLE coach_preferences
      ADD CONSTRAINT coach_preferences_memory_mode_check
      CHECK (memory_mode IN ('off', 'standard', 'infinity'));
  END IF;
END $$;
