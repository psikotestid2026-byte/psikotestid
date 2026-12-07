import {
  SSW_FORMULA_TYPE,
  SSW_TEST_CATEGORY,
  SSW_TEST_CODE,
  SSW_TEST_DESCRIPTION,
  SSW_TEST_INSTRUCTIONS,
  SSW_TEST_NAME,
  SSW_TEST_PRICE,
  buildSswQuestionDefinitions,
  sswScoringConfigData,
} from '@/lib/scoring/ssw';

function dollar(value: string): string {
  if (value.includes('$ssw$')) {
    throw new Error('Seed text contains the dollar-quote tag.');
  }
  return `$ssw$${value}$ssw$`;
}

function quote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function renderSswMigrationSql(): string {
  const questions = buildSswQuestionDefinitions()
    .map((question) => {
      const payload = JSON.stringify(question.question_data);
      return `    (${quote(SSW_TEST_CODE)}, ${quote(question.question_type)}, ${dollar(payload)}, ${question.order_number})`;
    })
    .join(',\n');

  const config = JSON.stringify(sswScoringConfigData());

  return `-- 0024_ssw_interest.sql
-- Additive seed for Minat SSW (Tokutei Ginou).
-- Safe to re-run. The column guard is skipped when it already exists.
-- Inserts are skipped when the test, question order, or scoring row already exists.

ALTER TABLE master_tests
  ADD COLUMN IF NOT EXISTS administration_mode VARCHAR(20) NOT NULL DEFAULT 'self';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'master_tests_administration_mode_check'
  ) THEN
    ALTER TABLE master_tests
      ADD CONSTRAINT master_tests_administration_mode_check
      CHECK (administration_mode IN ('self', 'clinician'));
  END IF;
END $$;

INSERT INTO master_tests (
  code, name, category, description, duration_sec, price, instructions, is_active, administration_mode
) VALUES
  (${quote(SSW_TEST_CODE)}, ${quote(SSW_TEST_NAME)}, ${quote(SSW_TEST_CATEGORY)}, ${dollar(SSW_TEST_DESCRIPTION)}, 0, ${SSW_TEST_PRICE.toFixed(2)}, ${dollar(SSW_TEST_INSTRUCTIONS)}, TRUE, 'self')
ON CONFLICT (code) DO NOTHING;

INSERT INTO question_banks (test_id, question_type, question_data, order_number)
SELECT mt.id, v.question_type, v.question_data::jsonb, v.order_number
FROM master_tests mt
JOIN (
  VALUES
${questions}
) AS v(code, question_type, question_data, order_number)
  ON mt.code = v.code
WHERE NOT EXISTS (
  SELECT 1 FROM question_banks qb
  WHERE qb.test_id = mt.id AND qb.order_number = v.order_number
);

INSERT INTO scoring_configs (test_id, formula_type, config_data)
SELECT mt.id, v.formula_type, v.config_data::jsonb
FROM master_tests mt
JOIN (
  VALUES
    (${quote(SSW_TEST_CODE)}, ${quote(SSW_FORMULA_TYPE)}, ${dollar(config)})
) AS v(code, formula_type, config_data)
  ON mt.code = v.code
WHERE NOT EXISTS (
  SELECT 1 FROM scoring_configs sc WHERE sc.test_id = mt.id
);
`;
}
