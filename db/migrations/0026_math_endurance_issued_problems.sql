-- 0026_math_endurance_issued_problems.sql
-- Additive column so the scored problem stream can be issued before answers arrive.
-- Safe to re-run. No drops, renames, deletes, or updates to existing rows.

ALTER TABLE math_endurance_sessions
  ADD COLUMN IF NOT EXISTS issued_problems JSONB NOT NULL DEFAULT '[]'::jsonb;
