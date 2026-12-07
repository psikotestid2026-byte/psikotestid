import {
  BAT23_BANDS,
  BAT23_INSTRUCTION,
  BAT23_ITEMS,
  BAT23_OPTIONS,
  DASS42_BANDS,
  DASS42_INSTRUCTION,
  DASS42_ITEMS,
  DASS42_OPTIONS,
  HAMA_BANDS,
  HAMA_INSTRUCTION,
  HAMA_ITEMS,
  HAMA_OPTIONS,
  SRQ20_BANDS,
  SRQ20_INSTRUCTION,
  SRQ20_ITEMS,
  SRQ20_OPTIONS,
} from '@/lib/scoring/screening';

interface SeedTest {
  code: string;
  name: string;
  description: string;
  instructions: string;
  administrationMode: 'self' | 'clinician';
  formulaType: string;
  questionType: string;
  options: readonly string[];
  items: { number: number; text: string; aspect: string }[];
  norms: unknown;
}

const TESTS: SeedTest[] = [
  {
    code: 'bat23',
    name: 'Burnout Assessment Tool (BAT-23)',
    description: 'Skrining kelelahan kerja 23 butir. Skor aspek dan total adalah rata-rata. Bukan diagnosis klinis.',
    instructions: BAT23_INSTRUCTION,
    administrationMode: 'self',
    formulaType: 'bat23_mean',
    questionType: 'scale',
    options: BAT23_OPTIONS,
    items: BAT23_ITEMS,
    norms: BAT23_BANDS,
  },
  {
    code: 'dass42',
    name: 'Depression Anxiety Stress Scales (DASS-42)',
    description: 'Skrining depresi, kecemasan, dan stres 42 butir selama seminggu terakhir. Skor adalah jumlah. Bukan diagnosis klinis.',
    instructions: DASS42_INSTRUCTION,
    administrationMode: 'self',
    formulaType: 'dass42_sum',
    questionType: 'scale',
    options: DASS42_OPTIONS,
    items: DASS42_ITEMS,
    norms: DASS42_BANDS,
  },
  {
    code: 'hama',
    name: 'Hamilton Anxiety Rating Scale (HAM-A)',
    description: 'Skrining kecemasan 14 butir yang diisi lewat skor klinisi, bukan oleh kandidat. Bukan diagnosis klinis.',
    instructions: HAMA_INSTRUCTION,
    administrationMode: 'clinician',
    formulaType: 'hama_clinician_sum',
    questionType: 'clinician_scale',
    options: HAMA_OPTIONS.map((option) => `${option.value} ${option.label}`),
    items: HAMA_ITEMS,
    norms: HAMA_BANDS,
  },
  {
    code: 'srq20',
    name: 'Self-Reporting Questionnaire (SRQ-20)',
    description: 'Skrining 20 butir Ya/Tidak untuk 30 hari terakhir. Butir 17 menyimpan flag kritis. Bukan diagnosis klinis.',
    instructions: SRQ20_INSTRUCTION,
    administrationMode: 'self',
    formulaType: 'srq20_sum',
    questionType: 'yes_no',
    options: SRQ20_OPTIONS,
    items: SRQ20_ITEMS,
    norms: SRQ20_BANDS,
  },
];

function dollar(value: string): string {
  if (value.includes('$scr$')) {
    throw new Error('Seed text contains the dollar-quote tag.');
  }
  return `$scr$${value}$scr$`;
}

function quote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function renderScreeningMigrationSql(): string {
  const testValues = TESTS.map(
    (test) =>
      `  (${quote(test.code)}, ${quote(test.name)}, 'SCREENING', ${dollar(test.description)}, 0, 15000.00, ${dollar(test.instructions)}, TRUE, ${quote(test.administrationMode)})`
  ).join(',\n');

  const questionValues = TESTS.flatMap((test) =>
    test.items.map((item) => {
      const payload = JSON.stringify({
        text: item.text,
        aspect: item.aspect,
        options: [...test.options],
      });
      return `    (${quote(test.code)}, ${quote(test.questionType)}, ${dollar(payload)}, ${item.number})`;
    })
  ).join(',\n');

  const configValues = TESTS.map((test) => {
    const payload = JSON.stringify({
      score: test.formulaType,
      administration_mode: test.administrationMode,
      norms: test.norms,
      disclaimer: 'Alat skrining tingkat keparahan gejala, bukan diagnosis klinis.',
    });
    return `    (${quote(test.code)}, ${quote(test.formulaType)}, ${dollar(payload)})`;
  }).join(',\n');

  return `-- 0022_screening_instruments.sql
-- Additive seed for BAT-23, DASS-42, HAM-A, and SRQ-20.
-- Additive only: new column, new table, and inserts. Existing rows are left untouched.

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

CREATE TABLE IF NOT EXISTS screening_alerts (
  id BIGSERIAL PRIMARY KEY,
  participant_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  campaign_id BIGINT REFERENCES campaigns(id) ON DELETE SET NULL,
  test_code VARCHAR(50) NOT NULL,
  flag_code VARCHAR(50) NOT NULL,
  item_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ,
  last_error TEXT,
  CONSTRAINT screening_alerts_flag_check CHECK (flag_code IN ('critical_self_harm')),
  CONSTRAINT screening_alerts_participant_flag_uq UNIQUE (participant_id, flag_code)
);

CREATE INDEX IF NOT EXISTS idx_screening_alerts_participant
  ON screening_alerts (participant_id);

INSERT INTO master_tests (
  code, name, category, description, duration_sec, price, instructions, is_active, administration_mode
) VALUES
${testValues}
ON CONFLICT (code) DO NOTHING;

INSERT INTO question_banks (test_id, question_type, question_data, order_number)
SELECT mt.id, v.question_type, v.question_data::jsonb, v.order_number
FROM master_tests mt
JOIN (
  VALUES
${questionValues}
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
${configValues}
) AS v(code, formula_type, config_data)
  ON mt.code = v.code
WHERE NOT EXISTS (
  SELECT 1 FROM scoring_configs sc WHERE sc.test_id = mt.id
);
`;
}
