-- 0025_math_endurance.sql
-- Additive seed for Math Endurance (Kraepelin/Pauli-style speeded addition).
-- Safe to re-run. Inserts are skipped when the test, question order, or scoring row already exists.
-- Session rows keep scored timing and recorded problems so a reload cannot grant extra time.

CREATE TABLE IF NOT EXISTS math_endurance_sessions (
  id BIGSERIAL PRIMARY KEY,
  participant_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  test_id BIGINT NOT NULL REFERENCES master_tests(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'practice',
  practice_index INTEGER NOT NULL DEFAULT 0,
  practice_problems JSONB NOT NULL DEFAULT '[]'::jsonb,
  practice_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  scored_started_at TIMESTAMPTZ,
  scored_ends_at TIMESTAMPTZ,
  current_problem JSONB,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT math_endurance_sessions_status_check
    CHECK (status IN ('practice', 'ready', 'scored', 'completed')),
  CONSTRAINT math_endurance_sessions_participant_test_uq UNIQUE (participant_id, test_id)
);

CREATE INDEX IF NOT EXISTS idx_math_endurance_sessions_participant
  ON math_endurance_sessions (participant_id);

INSERT INTO master_tests (
  code, name, category, description, duration_sec, price, instructions, is_active, administration_mode
) VALUES
  ('math_endurance', 'Math Endurance', 'COGNITIVE', $me$Tes penjumlahan berkecepatan dengan metode Kraepelin/Pauli. Mengukur ritme kerja, ketelitian, kestabilan fokus, dan daya tahan terhadap kelelahan saat mengerjakan tugas rutin berulang di bawah tekanan waktu.$me$, 300, 30000.00, $me$Kerjakan penjumlahan dua angka satuan. Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Tes terdiri dari 10 blok, masing-masing 30 detik, berjalan terus-menerus.$me$, TRUE, 'self')
ON CONFLICT (code) DO NOTHING;

INSERT INTO question_banks (test_id, question_type, question_data, order_number)
SELECT mt.id, 'speeded_addition', $me${"text":"Kerjakan penjumlahan dua angka satuan. Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Tes terdiri dari 10 blok, masing-masing 30 detik, berjalan terus-menerus.","rule":"Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Contoh: 6 + 6 = 12, jawaban yang dimasukkan adalah 2. Jumlah 10 dijawab 0.","blocks":10,"block_duration_sec":30,"practice_count":5,"operand_min":1,"operand_max":9}$me$::jsonb, 1
FROM master_tests mt
WHERE mt.code = 'math_endurance'
  AND NOT EXISTS (
    SELECT 1 FROM question_banks qb
    WHERE qb.test_id = mt.id AND qb.order_number = 1
  );

INSERT INTO scoring_configs (test_id, formula_type, config_data)
SELECT mt.id, 'math_endurance_kraepelin', $me${"score":"math_endurance_kraepelin","administration_mode":"self","blocks":10,"block_duration_sec":30,"practice_count":5,"operand_min":1,"operand_max":9,"answer_rule":"last_digit","stdev":"population","categorize_unrounded":true}$me$::jsonb
FROM master_tests mt
WHERE mt.code = 'math_endurance'
  AND NOT EXISTS (
    SELECT 1 FROM scoring_configs sc WHERE sc.test_id = mt.id
  );
