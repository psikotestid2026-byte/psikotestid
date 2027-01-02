/**
 * Math Endurance (Kraepelin / Pauli-style speeded addition).
 * Categories use unrounded values. Rounding is display-only.
 * Population standard deviation divides by n, not n - 1.
 */

export const MATH_ENDURANCE_TEST_CODE = 'math_endurance';
export const MATH_ENDURANCE_TEST_NAME = 'Modified Endurance Test';
export const MATH_ENDURANCE_TEST_CATEGORY = 'COGNITIVE';
export const MATH_ENDURANCE_TEST_PRICE = 30000;
export const MATH_ENDURANCE_FORMULA_TYPE = 'math_endurance_kraepelin';
export const MATH_ENDURANCE_BLOCK_COUNT = 10;
export const MATH_ENDURANCE_BLOCK_DURATION_SEC = 30;
export const MATH_ENDURANCE_BREAK_DURATION_SEC = 5;
export const MATH_ENDURANCE_BREAK_COUNT = MATH_ENDURANCE_BLOCK_COUNT - 1;
/** Sessions started before breaks used a continuous 5-minute window. */
export const MATH_ENDURANCE_LEGACY_DURATION_SEC =
  MATH_ENDURANCE_BLOCK_COUNT * MATH_ENDURANCE_BLOCK_DURATION_SEC;
export const MATH_ENDURANCE_TOTAL_DURATION_SEC =
  MATH_ENDURANCE_LEGACY_DURATION_SEC + MATH_ENDURANCE_BREAK_COUNT * MATH_ENDURANCE_BREAK_DURATION_SEC;
export const MATH_ENDURANCE_PRACTICE_COUNT = 5;
export const MATH_ENDURANCE_DURATION_SEC = MATH_ENDURANCE_TOTAL_DURATION_SEC;

export const MATH_ENDURANCE_TEST_DESCRIPTION =
  'Tes penjumlahan berkecepatan dengan metode Kraepelin/Pauli. Mengukur ritme kerja, ketelitian, kestabilan fokus, dan daya tahan terhadap kelelahan saat mengerjakan tugas rutin berulang di bawah tekanan waktu.';

export const MATH_ENDURANCE_TEST_INSTRUCTIONS =
  'Kerjakan penjumlahan dua angka satuan. Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Tes terdiri dari 10 blok, masing-masing 30 detik. Setiap blok berjalan terus-menerus. Setelah blok 1 sampai 9 ada jeda 5 detik. Sesi dinilai berlangsung 5 menit 45 detik.';

export const MATH_ENDURANCE_RULE_TEXT =
  'Jika hasil 10 atau lebih, masukkan hanya angka belakangnya. Contoh: 6 + 6 = 12, jawaban yang dimasukkan adalah 2. Jumlah 10 dijawab 0.';

export const MATH_ENDURANCE_ACCURACY_UNAVAILABLE =
  'Ketelitian tidak dapat dihitung karena tidak ada soal yang dijawab.';

export const MATH_ENDURANCE_WHAT_IT_MEASURES =
  'Kandidat mengerjakan penjumlahan sederhana dalam 10 blok × 30 detik, dengan jeda 5 detik setelah blok 1 sampai 9. Tes ini mengukur ritme kerja, ketelitian, kestabilan fokus, dan daya tahan terhadap kelelahan saat mengerjakan tugas rutin berulang di bawah tekanan waktu.';

export const MATH_ENDURANCE_CHART_TITLE = 'Dinamika Ritme & Kurva Kerja';

export const MATH_ENDURANCE_CHART_CORRECT_NOTE =
  'Garis biru (Benar): jumlah jawaban benar di setiap blok (B1–B10). Idealnya garis biru tinggi, rata, atau menanjak perlahan ke kanan.';

export const MATH_ENDURANCE_CHART_WRONG_NOTE =
  'Garis merah (Salah): jumlah jawaban salah di setiap blok. Idealnya garis merah selalu rendah mendekati angka nol.';

export const MATH_ENDURANCE_CHART_RUSH_WARNING =
  'Jika garis merah menyamai atau lebih tinggi dari garis biru, kandidat bekerja terburu-buru.';

export const MATH_ENDURANCE_CHART_FATIGUE_WARNING =
  'Jika garis biru turun tajam di blok 6–10, kandidat mulai mengalami kelelahan mental.';

export type SpeedCategory = 'Sangat Cepat' | 'Cepat' | 'Rata-rata' | 'Lambat';
export type AccuracyCategory = 'Sangat Teliti' | 'Teliti' | 'Cukup Teliti' | 'Rawan Ceroboh';
export type StabilityCategory = 'Sangat Konsisten' | 'Konsisten' | 'Fluktuatif';
export type SlopeCategory = 'Meningkat (Adaptif)' | 'Sangat Tahan Tekanan' | 'Rentan Kelelahan';

export type CandidateTypeName =
  | 'Cepat & Teliti'
  | 'Cepat tapi Rawan Ceroboh'
  | 'Lambat tapi Sangat Teliti'
  | 'Fluktuatif & Rentan Kelelahan';

export interface MathEnduranceProblem {
  a: number;
  b: number;
}

export interface MathEnduranceRecordedAnswer {
  seq?: number;
  block: number;
  a: number;
  b: number;
  answer: number;
  answered_at?: string;
  entered_at?: string;
  received_at?: string;
}

export interface MathEnduranceBlockTally {
  block: number;
  correct: number;
  wrong: number;
  answered: number;
}

export interface MathEnduranceCandidateType {
  name: CandidateTypeName;
  interpretation: string;
}

export interface MathEnduranceScore {
  completed: true;
  instrument: 'math_endurance';
  block_count: number;
  blocks: MathEnduranceBlockTally[];
  total_correct: number;
  total_wrong: number;
  total_answered: number;
  speed: number;
  speed_display: string;
  speed_category: SpeedCategory;
  accuracy: number | null;
  accuracy_display: string;
  accuracy_category: AccuracyCategory | null;
  accuracy_available: boolean;
  stability: number;
  stability_display: string;
  stability_category: StabilityCategory;
  slope: number;
  slope_display: string;
  slope_category: SlopeCategory;
  candidate_types: MathEnduranceCandidateType[];
  interpretation: string;
  chart_notes: string[];
}

export function isMathEnduranceTestCode(code: string | null | undefined): boolean {
  return String(code || '').trim().toLowerCase() === MATH_ENDURANCE_TEST_CODE;
}

export function lastDigitOfSum(a: number, b: number): number {
  return (a + b) % 10;
}

export function isValidOperand(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 9;
}

export function parseAnswerDigit(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 9) return value;
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!/^[0-9]$/.test(text)) return null;
  return Number(text);
}

export function populationStdev(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function categorizeSpeed(speed: number): SpeedCategory {
  if (speed >= 25) return 'Sangat Cepat';
  if (speed >= 20) return 'Cepat';
  if (speed >= 14) return 'Rata-rata';
  return 'Lambat';
}

export function categorizeAccuracy(accuracy: number): AccuracyCategory {
  if (accuracy >= 95) return 'Sangat Teliti';
  if (accuracy >= 90) return 'Teliti';
  if (accuracy >= 80) return 'Cukup Teliti';
  return 'Rawan Ceroboh';
}

export function categorizeStability(stability: number): StabilityCategory {
  if (stability <= 2.0) return 'Sangat Konsisten';
  if (stability <= 4.0) return 'Konsisten';
  return 'Fluktuatif';
}

export function categorizeSlope(slope: number): SlopeCategory {
  if (slope >= 2.0) return 'Meningkat (Adaptif)';
  if (slope >= -1.5) return 'Sangat Tahan Tekanan';
  return 'Rentan Kelelahan';
}

export const CANDIDATE_TYPE_INTERPRETATIONS: Record<CandidateTypeName, string> = {
  'Cepat & Teliti': 'Produktif, cekatan, tetap akurat meski dikejar target waktu.',
  'Cepat tapi Rawan Ceroboh': 'Sangat gesit, namun terburu-buru sehingga banyak melakukan kesalahan.',
  'Lambat tapi Sangat Teliti': 'Bekerja pelan, hati-hati, dan metodis; sangat jarang membuat kesalahan.',
  'Fluktuatif & Rentan Kelelahan':
    'Fokus mudah naik-turun dan performa menurun di akhir sesi kerja monoton.',
};

export function matchCandidateTypes(input: {
  speed: number;
  accuracy: number | null;
  stability: number;
  slope: number;
}): MathEnduranceCandidateType[] {
  const types: MathEnduranceCandidateType[] = [];
  const accuracy = input.accuracy;

  if (input.speed >= 20 && accuracy != null && accuracy >= 90 && input.slope >= -1.5) {
    types.push({
      name: 'Cepat & Teliti',
      interpretation: CANDIDATE_TYPE_INTERPRETATIONS['Cepat & Teliti'],
    });
  }
  if (input.speed >= 20 && accuracy != null && accuracy < 80) {
    types.push({
      name: 'Cepat tapi Rawan Ceroboh',
      interpretation: CANDIDATE_TYPE_INTERPRETATIONS['Cepat tapi Rawan Ceroboh'],
    });
  }
  if (input.speed < 14 && accuracy != null && accuracy >= 95) {
    types.push({
      name: 'Lambat tapi Sangat Teliti',
      interpretation: CANDIDATE_TYPE_INTERPRETATIONS['Lambat tapi Sangat Teliti'],
    });
  }
  if (input.stability > 4.0 && input.slope < -1.5) {
    types.push({
      name: 'Fluktuatif & Rentan Kelelahan',
      interpretation: CANDIDATE_TYPE_INTERPRETATIONS['Fluktuatif & Rentan Kelelahan'],
    });
  }
  return types;
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  const scaled = value * factor;
  const rounded = scaled < 0 ? -Math.round(Math.abs(scaled)) : Math.round(scaled);
  return rounded / factor;
}

function formatIdDecimal(value: number, digits: number): string {
  return roundTo(value, digits).toFixed(digits).replace('.', ',');
}

export function formatSpeedDisplay(speed: number): string {
  return formatIdDecimal(speed, 1);
}

export function formatAccuracyDisplay(accuracy: number | null): string {
  if (accuracy == null || !Number.isFinite(accuracy)) return 'Tidak tersedia';
  return `${formatIdDecimal(accuracy, 1)}%`;
}

export function formatStabilityDisplay(stability: number): string {
  return formatIdDecimal(stability, 2);
}

export function formatSlopeDisplay(slope: number): string {
  const rounded = roundTo(slope, 1);
  const text = formatIdDecimal(Math.abs(rounded), 1);
  if (rounded > 0) return `+${text}`;
  if (rounded < 0) return `-${text}`;
  return text;
}

const SPEED_MEANING: Record<SpeedCategory, string> = {
  'Sangat Cepat': 'Rata-rata jawaban benar per blok berada pada 25 soal atau lebih.',
  Cepat: 'Rata-rata jawaban benar per blok berada pada 20 sampai di bawah 25 soal.',
  'Rata-rata': 'Rata-rata jawaban benar per blok berada pada 14 sampai di bawah 20 soal.',
  Lambat: 'Rata-rata jawaban benar per blok berada di bawah 14 soal.',
};

const ACCURACY_MEANING: Record<AccuracyCategory, string> = {
  'Sangat Teliti': 'Sekurangnya 95% soal yang dikerjakan dijawab benar.',
  Teliti: 'Persentase jawaban benar berada pada 90% sampai di bawah 95%.',
  'Cukup Teliti': 'Persentase jawaban benar berada pada 80% sampai di bawah 90%.',
  'Rawan Ceroboh': 'Persentase jawaban benar berada di bawah 80%.',
};

const STABILITY_MEANING: Record<StabilityCategory, string> = {
  'Sangat Konsisten': 'Simpangan baku jumlah benar tiap blok paling besar 2,0, sehingga naik-turunnya kecil.',
  Konsisten: 'Simpangan baku jumlah benar tiap blok lebih dari 2,0 dan paling besar 4,0.',
  Fluktuatif: 'Simpangan baku jumlah benar tiap blok lebih dari 4,0, sehingga jumlah benar tiap blok naik-turun lebih jauh dari rata-ratanya.',
};

const SLOPE_MEANING: Record<SlopeCategory, string> = {
  'Meningkat (Adaptif)': 'Rata-rata benar pada blok 6–10 lebih tinggi sekurang-kurangnya 2,0 soal dibanding blok 1–5.',
  'Sangat Tahan Tekanan': 'Selisih rata-rata benar paruh akhir dikurangi paruh awal berada pada −1,5 sampai di bawah +2,0.',
  'Rentan Kelelahan': 'Rata-rata benar pada blok 6–10 lebih rendah lebih dari 1,5 soal dibanding blok 1–5.',
};

export function buildMathEnduranceInterpretation(input: {
  speedCategory: SpeedCategory;
  accuracyCategory: AccuracyCategory | null;
  stabilityCategory: StabilityCategory;
  slopeCategory: SlopeCategory;
  speed: number;
  accuracy: number | null;
}): string {
  const parts = [
    `Kecepatan Kerja adalah rata-rata jumlah soal yang dijawab benar per blok. ${SPEED_MEANING[input.speedCategory]}`,
    input.accuracyCategory
      ? `Ketelitian adalah persentase jawaban benar dari total soal yang dikerjakan. ${ACCURACY_MEANING[input.accuracyCategory]}`
      : MATH_ENDURANCE_ACCURACY_UNAVAILABLE,
    `Stabilitas Ritme adalah seberapa jauh jumlah benar tiap blok naik-turun dari rata-ratanya. Makin kecil angkanya, makin stabil. ${STABILITY_MEANING[input.stabilityCategory]}`,
    `Kurva Ketahanan adalah rata-rata benar pada blok 6–10 dikurangi rata-rata benar pada blok 1–5. ${SLOPE_MEANING[input.slopeCategory]}`,
  ];
  if (input.speed >= 20 && input.accuracy != null && input.accuracy < 80) {
    parts.push(
      'Jangan hanya melihat Kecepatan Kerja saja. Kandidat yang cepat tetapi akurasinya di bawah 80% (Rawan Ceroboh) berisiko tinggi menghasilkan banyak kesalahan.'
    );
  }
  return parts.join(' ');
}

function emptyBlocks(): MathEnduranceBlockTally[] {
  return Array.from({ length: MATH_ENDURANCE_BLOCK_COUNT }, (_, index) => ({
    block: index + 1,
    correct: 0,
    wrong: 0,
    answered: 0,
  }));
}

export function tallyRecordedAnswers(answers: MathEnduranceRecordedAnswer[]): MathEnduranceBlockTally[] {
  const blocks = emptyBlocks();
  for (const item of answers) {
    const block = Number(item.block);
    if (!Number.isInteger(block) || block < 1 || block > MATH_ENDURANCE_BLOCK_COUNT) continue;
    if (!isValidOperand(item.a) || !isValidOperand(item.b)) continue;
    const digit = parseAnswerDigit(item.answer);
    if (digit == null) continue;
    const slot = blocks[block - 1];
    slot.answered += 1;
    if (digit === lastDigitOfSum(item.a, item.b)) slot.correct += 1;
    else slot.wrong += 1;
  }
  return blocks;
}

export function scoreFromBlockTallies(blocks: MathEnduranceBlockTally[]): MathEnduranceScore {
  const normalized = emptyBlocks().map((slot, index) => {
    const source = blocks[index];
    const correct = Math.max(0, Math.trunc(Number(source?.correct) || 0));
    const wrong = Math.max(0, Math.trunc(Number(source?.wrong) || 0));
    return { block: index + 1, correct, wrong, answered: correct + wrong };
  });

  const correctSeries = normalized.map((block) => block.correct);
  const totalCorrect = correctSeries.reduce((sum, value) => sum + value, 0);
  const totalWrong = normalized.reduce((sum, block) => sum + block.wrong, 0);
  const totalAnswered = totalCorrect + totalWrong;
  const speed = totalCorrect / MATH_ENDURANCE_BLOCK_COUNT;
  const accuracyAvailable = totalAnswered > 0;
  const accuracy = accuracyAvailable ? (totalCorrect / totalAnswered) * 100 : null;
  const stability = populationStdev(correctSeries);
  const firstHalf = correctSeries.slice(0, 5).reduce((sum, value) => sum + value, 0) / 5;
  const secondHalf = correctSeries.slice(5, 10).reduce((sum, value) => sum + value, 0) / 5;
  const slope = secondHalf - firstHalf;

  const speedCategory = categorizeSpeed(speed);
  const accuracyCategory = accuracy == null ? null : categorizeAccuracy(accuracy);
  const stabilityCategory = categorizeStability(stability);
  const slopeCategory = categorizeSlope(slope);
  const candidateTypes = matchCandidateTypes({ speed, accuracy, stability, slope });

  const chartNotes = [MATH_ENDURANCE_CHART_CORRECT_NOTE, MATH_ENDURANCE_CHART_WRONG_NOTE];
  if (normalized.some((block) => block.wrong >= block.correct && block.answered > 0)) {
    chartNotes.push(MATH_ENDURANCE_CHART_RUSH_WARNING);
  }
  if (slopeCategory === 'Rentan Kelelahan') {
    chartNotes.push(MATH_ENDURANCE_CHART_FATIGUE_WARNING);
  }

  const interpretation = buildMathEnduranceInterpretation({
    speedCategory,
    accuracyCategory,
    stabilityCategory,
    slopeCategory,
    speed,
    accuracy,
  });

  return {
    completed: true,
    instrument: 'math_endurance',
    block_count: MATH_ENDURANCE_BLOCK_COUNT,
    blocks: normalized,
    total_correct: totalCorrect,
    total_wrong: totalWrong,
    total_answered: totalAnswered,
    speed,
    speed_display: formatSpeedDisplay(speed),
    speed_category: speedCategory,
    accuracy,
    accuracy_display: formatAccuracyDisplay(accuracy),
    accuracy_category: accuracyCategory,
    accuracy_available: accuracyAvailable,
    stability,
    stability_display: formatStabilityDisplay(stability),
    stability_category: stabilityCategory,
    slope,
    slope_display: formatSlopeDisplay(slope),
    slope_category: slopeCategory,
    candidate_types: candidateTypes,
    interpretation,
    chart_notes: chartNotes,
  };
}

export function calculateMathEnduranceScore(raw: unknown): MathEnduranceScore {
  const answers = readRecordedAnswers(raw);
  return scoreFromBlockTallies(tallyRecordedAnswers(answers));
}

export function readRecordedAnswers(raw: unknown): MathEnduranceRecordedAnswer[] {
  if (!raw) return [];
  const source = Array.isArray(raw)
    ? raw
    : typeof raw === 'object' && Array.isArray((raw as { answers?: unknown }).answers)
      ? ((raw as { answers: unknown[] }).answers)
      : [];
  const answers: MathEnduranceRecordedAnswer[] = [];
  for (const item of source) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const block = Number(row.block);
    const a = Number(row.a);
    const b = Number(row.b);
    const answer = parseAnswerDigit(row.answer);
    const seq = Number(row.seq);
    if (!Number.isInteger(block) || answer == null) continue;
    answers.push({
      seq: Number.isInteger(seq) && seq > 0 ? seq : undefined,
      block,
      a,
      b,
      answer,
      answered_at: typeof row.answered_at === 'string' ? row.answered_at : undefined,
      entered_at: typeof row.entered_at === 'string' ? row.entered_at : undefined,
      received_at: typeof row.received_at === 'string' ? row.received_at : undefined,
    });
  }
  return answers;
}

export function isMathEnduranceScore(value: unknown): value is MathEnduranceScore {
  if (!value || typeof value !== 'object') return false;
  const score = value as Partial<MathEnduranceScore>;
  return (
    score.completed === true &&
    score.instrument === 'math_endurance' &&
    Array.isArray(score.blocks) &&
    score.blocks.length === MATH_ENDURANCE_BLOCK_COUNT
  );
}

export interface MathEnduranceReportModel {
  title: string;
  whatItMeasures: string;
  interpretation: string;
  chartTitle: string;
  chartNotes: string[];
  indicators: Array<{ label: string; value: string; category: string }>;
  blocks: MathEnduranceBlockTally[];
  candidateTypes: MathEnduranceCandidateType[];
}

export function mathEnduranceReportModel(
  code: string | null | undefined,
  scoring: unknown
): MathEnduranceReportModel | null {
  const normalized = String(code || '').trim().toLowerCase();
  if (normalized && normalized !== MATH_ENDURANCE_TEST_CODE) return null;
  const score = isMathEnduranceScore(scoring)
    ? scoring
    : scoring && typeof scoring === 'object' && Array.isArray((scoring as { answers?: unknown }).answers)
      ? calculateMathEnduranceScore(scoring)
      : null;
  if (!score) return null;
  const interpretation = buildMathEnduranceInterpretation({
    speedCategory: score.speed_category,
    accuracyCategory: score.accuracy_category,
    stabilityCategory: score.stability_category,
    slopeCategory: score.slope_category,
    speed: score.speed,
    accuracy: score.accuracy,
  });
  return {
    title: MATH_ENDURANCE_TEST_NAME,
    whatItMeasures: MATH_ENDURANCE_WHAT_IT_MEASURES,
    interpretation,
    chartTitle: MATH_ENDURANCE_CHART_TITLE,
    chartNotes: score.chart_notes,
    indicators: [
      {
        label: 'Kecepatan Kerja',
        value: `${formatSpeedDisplay(score.speed)} soal/blok`,
        category: score.speed_category,
      },
      {
        label: 'Ketelitian',
        value: formatAccuracyDisplay(score.accuracy),
        category: score.accuracy_category || 'Tidak tersedia',
      },
      {
        label: 'Stabilitas Ritme',
        value: formatStabilityDisplay(score.stability),
        category: score.stability_category,
      },
      {
        label: 'Kurva Ketahanan',
        value: formatSlopeDisplay(score.slope),
        category: score.slope_category,
      },
    ],
    blocks: score.blocks,
    candidateTypes: score.candidate_types,
  };
}

export function mathEnduranceSummaryText(code: string | null | undefined, scoring: unknown): string | null {
  const model = mathEnduranceReportModel(code, scoring);
  if (!model) return null;
  const speed = model.indicators[0];
  const accuracy = model.indicators[1];
  return `${speed.value} · ${speed.category} · ${accuracy.value} · ${accuracy.category}`;
}

export function mathEnduranceScoringConfigData(): Record<string, unknown> {
  return {
    score: MATH_ENDURANCE_FORMULA_TYPE,
    administration_mode: 'self',
    blocks: MATH_ENDURANCE_BLOCK_COUNT,
    block_duration_sec: MATH_ENDURANCE_BLOCK_DURATION_SEC,
    break_duration_sec: MATH_ENDURANCE_BREAK_DURATION_SEC,
    break_count: MATH_ENDURANCE_BREAK_COUNT,
    total_duration_sec: MATH_ENDURANCE_TOTAL_DURATION_SEC,
    practice_count: MATH_ENDURANCE_PRACTICE_COUNT,
    operand_min: 1,
    operand_max: 9,
    answer_rule: 'last_digit',
    stdev: 'population',
    categorize_unrounded: true,
  };
}

export function mathEnduranceQuestionDefinition(): {
  question_type: string;
  order_number: number;
  question_data: Record<string, unknown>;
} {
  return {
    question_type: 'speeded_addition',
    order_number: 1,
    question_data: {
      text: MATH_ENDURANCE_TEST_INSTRUCTIONS,
      rule: MATH_ENDURANCE_RULE_TEXT,
      blocks: MATH_ENDURANCE_BLOCK_COUNT,
      block_duration_sec: MATH_ENDURANCE_BLOCK_DURATION_SEC,
      break_duration_sec: MATH_ENDURANCE_BREAK_DURATION_SEC,
      break_count: MATH_ENDURANCE_BREAK_COUNT,
      practice_count: MATH_ENDURANCE_PRACTICE_COUNT,
      operand_min: 1,
      operand_max: 9,
    },
  };
}

/** Guide worked example, used by tests and the sample report. */
export const MATH_ENDURANCE_GUIDE_EXAMPLE_BLOCKS: MathEnduranceBlockTally[] = [
  { block: 1, correct: 14, wrong: 1, answered: 15 },
  { block: 2, correct: 15, wrong: 0, answered: 15 },
  { block: 3, correct: 16, wrong: 1, answered: 17 },
  { block: 4, correct: 15, wrong: 1, answered: 16 },
  { block: 5, correct: 15, wrong: 0, answered: 15 },
  { block: 6, correct: 16, wrong: 0, answered: 16 },
  { block: 7, correct: 17, wrong: 1, answered: 18 },
  { block: 8, correct: 16, wrong: 0, answered: 16 },
  { block: 9, correct: 17, wrong: 1, answered: 18 },
  { block: 10, correct: 19, wrong: 0, answered: 19 },
];
