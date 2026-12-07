-- 0023: Data Diri on the participant record.
-- Kota, perusahaan, and a one-time confirmation stamp.
-- Additive and idempotent. No DROP, DELETE, RENAME, or TRUNCATE.

ALTER TABLE participants ADD COLUMN IF NOT EXISTS city VARCHAR(255);
ALTER TABLE participants ADD COLUMN IF NOT EXISTS company_name VARCHAR(255);
ALTER TABLE participants ADD COLUMN IF NOT EXISTS profile_confirmed_at TIMESTAMPTZ;
