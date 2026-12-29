import {
  MATH_ENDURANCE_DURATION_SEC,
  MATH_ENDURANCE_FORMULA_TYPE,
  MATH_ENDURANCE_TEST_CATEGORY,
  MATH_ENDURANCE_TEST_CODE,
  MATH_ENDURANCE_TEST_DESCRIPTION,
  MATH_ENDURANCE_TEST_INSTRUCTIONS,
  MATH_ENDURANCE_TEST_NAME,
  MATH_ENDURANCE_TEST_PRICE,
  mathEnduranceQuestionDefinition,
  mathEnduranceScoringConfigData,
} from '@/lib/scoring/mathEndurance';

function dollar(value: string): string {
  if (value.includes('$me$')) {
    throw new Error('Seed text contains the dollar-quote tag.');
  }
  return `$me$${value}$me$`;
}

function quote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function renderMathEnduranceMigrationSql(): string {
  const question = mathEnduranceQuestionDefinition();
  const payload = JSON.stringify(question.question_data);
  const config = JSON.stringify(mathEnduranceScoringConfigData());

  return `-- 0025_math_endurance.sql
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
  (${quote(MATH_ENDURANCE_TEST_CODE)}, ${quote(MATH_ENDURANCE_TEST_NAME)}, ${quote(MATH_ENDURANCE_TEST_CATEGORY)}, ${dollar(MATH_ENDURANCE_TEST_DESCRIPTION)}, ${MATH_ENDURANCE_DURATION_SEC}, ${MATH_ENDURANCE_TEST_PRICE.toFixed(2)}, ${dollar(MATH_ENDURANCE_TEST_INSTRUCTIONS)}, TRUE, 'self')
ON CONFLICT (code) DO NOTHING;

INSERT INTO question_banks (test_id, question_type, question_data, order_number)
SELECT mt.id, ${quote(question.question_type)}, ${dollar(payload)}::jsonb, ${question.order_number}
FROM master_tests mt
WHERE mt.code = ${quote(MATH_ENDURANCE_TEST_CODE)}
  AND NOT EXISTS (
    SELECT 1 FROM question_banks qb
    WHERE qb.test_id = mt.id AND qb.order_number = ${question.order_number}
  );

INSERT INTO scoring_configs (test_id, formula_type, config_data)
SELECT mt.id, ${quote(MATH_ENDURANCE_FORMULA_TYPE)}, ${dollar(config)}::jsonb
FROM master_tests mt
WHERE mt.code = ${quote(MATH_ENDURANCE_TEST_CODE)}
  AND NOT EXISTS (
    SELECT 1 FROM scoring_configs sc WHERE sc.test_id = mt.id
  );
`;
}
