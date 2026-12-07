import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSswMigrationSql } from '@/db/sswSeedSql';
import { isIncompleteScore } from '@/lib/scoring/screening';
import {
  SSW_CLUSTERS,
  SSW_DIMENSIONS,
  SSW_FIELDS,
  SSW_MATCH_DENOMINATOR,
  SSW_PART1_ITEMS,
  SSW_SCREEN_ITEMS,
  buildSswQuestionDefinitions,
  calculateSswScore,
  fieldStatusLabel,
  formatSswPercent,
  isSswScore,
  sswClusterDifference,
  sswConstraintForCluster,
  sswDimensionScores,
  sswMatchPercent,
  sswRankScore,
  sswReportModel,
  type SswClusterCode,
  type SswDimensionKey,
  type SswScore,
} from '@/lib/scoring/ssw';

const PROFILE_ROWS: Record<SswClusterCode, number[]> = {
  A: [3, 5, 3, 1, 4, 5],
  B: [2, 2, 4, 2, 5, 3],
  C: [2, 1, 5, 4, 4, 3],
  D: [5, 2, 2, 3, 2, 2],
  E: [3, 2, 4, 5, 2, 3],
  F: [4, 2, 3, 3, 2, 4],
};

const SCREEN_RULES: Record<SswClusterCode, string[]> = {
  A: ['shift_malam', 'bahasa_jepang'],
  B: ['bahasa_jepang'],
  C: ['shift_malam', 'bahasa_jepang'],
  D: ['fisik', 'penempatan_daerah', 'bahasa_jepang'],
  E: ['shift_malam', 'bahasa_jepang'],
  F: ['fisik', 'shift_malam', 'sim', 'bahasa_jepang'],
};

function profile(values: number[]) {
  return Object.fromEntries(SSW_DIMENSIONS.map((dimension, index) => [dimension.key, values[index]])) as Record<
    SswDimensionKey,
    number
  >;
}

function answersFor(input: {
  dimensions: number[];
  screens?: Array<string | null>;
  choices?: string[];
  likertOverride?: Record<number, string | number | null>;
}): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  input.dimensions.forEach((score, index) => {
    answers[String(index * 2)] = String(score);
    answers[String(index * 2 + 1)] = String(score);
  });
  for (const [index, value] of Object.entries(input.likertOverride || {})) {
    answers[index] = value;
  }
  const screens = input.screens || ['Ya', 'Ya', 'Ya', 'Ya', 'Ya'];
  screens.forEach((value, index) => {
    answers[String(12 + index)] = value;
  });
  if (input.choices) answers['17'] = input.choices;
  return answers;
}

describe('SSW reference data', () => {
  it('keeps the six cluster profiles and screen rules from the matrix', () => {
    expect(SSW_MATCH_DENOMINATOR).toBe(24);
    expect(SSW_FIELDS).toHaveLength(19);
    expect(SSW_PART1_ITEMS).toHaveLength(12);
    expect(SSW_SCREEN_ITEMS).toHaveLength(5);
    for (const cluster of SSW_CLUSTERS) {
      const row = SSW_DIMENSIONS.map((dimension) => cluster.profile[dimension.key]);
      expect(row).toEqual(PROFILE_ROWS[cluster.code]);
      expect(cluster.screens).toEqual(SCREEN_RULES[cluster.code]);
      expect(cluster.column).toBe(cluster.code.charCodeAt(0) - 64);
    }
    SSW_DIMENSIONS.forEach((dimension, index) => {
      expect(SSW_PART1_ITEMS[index * 2].dimension).toBe(dimension.key);
      expect(SSW_PART1_ITEMS[index * 2 + 1].dimension).toBe(dimension.key);
    });
    const listed = SSW_CLUSTERS.flatMap((cluster) => cluster.fieldCodes);
    expect(new Set(listed).size).toBe(19);
    expect(listed.sort()).toEqual(SSW_FIELDS.map((field) => field.code).sort());
  });

  it('marks recruitment status without hiding those fields', () => {
    expect(fieldStatusLabel('closed')).toBe('Tidak menerima pendaftar baru');
    expect(fieldStatusLabel('upcoming')).toBe('Perekrutan mulai 2027');
    expect(fieldStatusLabel('open')).toBeNull();
    expect(SSW_FIELDS.find((field) => field.code === 'food_service')?.status).toBe('closed');
    for (const code of ['linen_supply', 'resource_recycling', 'logistics_warehousing']) {
      expect(SSW_FIELDS.find((field) => field.code === code)?.status).toBe('upcoming');
    }
  });
});

describe('SSW dimension and match formulas', () => {
  it('averages a dimension only when both items are filled and above zero', () => {
    const scores = sswDimensionScores([5, 3, 4, 4, 1, 2, null, 5, 0, 5, 2, 2]);
    expect(scores.physical_outdoor).toBe(4);
    expect(scores.people_interaction).toBe(4);
    expect(scores.careful_repetitive).toBe(1.5);
    expect(scores.machine_technical).toBeNull();
    expect(scores.cleanliness_hygiene).toBeNull();
    expect(scores.shift_irregular).toBe(2);
  });

  it('converts the absolute gap sum with denominator 24', () => {
    expect(sswMatchPercent(0)).toBe(100);
    expect(sswMatchPercent(24)).toBe(0);
    expect(sswMatchPercent(6)).toBe(75);
    expect(sswMatchPercent(4)).toBeCloseTo(100 - (4 / 24) * 100, 10);
    expect(sswMatchPercent(null)).toBeNull();
    expect(sswRankScore(75, 2)).toBeCloseTo(75 - 2 / 1_000_000, 12);
  });

  it('leaves a cluster unscored when any dimension is empty', () => {
    const partial = sswDimensionScores([3, 3, 3, 3, 3, 3, 3, 3, 3, null, 3, 3]);
    expect(sswClusterDifference(partial, SSW_CLUSTERS[0].profile)).toBeNull();
  });
});

describe('SSW constraints', () => {
  it('flags only an exact Tidak and ignores a blank answer', () => {
    const declined = {
      fisik: 'Ya',
      shift_malam: 'Tidak',
      penempatan_daerah: 'Ya',
      sim: ' TIDAK ',
      bahasa_jepang: 'tidak',
    };
    expect(sswConstraintForCluster('A', declined).label).toBe('Kendala: shift malam, bahasa Jepang');
    expect(sswConstraintForCluster('B', declined).label).toBe('Kendala: bahasa Jepang');
    expect(sswConstraintForCluster('C', declined).label).toBe('Kendala: shift malam, bahasa Jepang');
    expect(sswConstraintForCluster('D', declined).label).toBe('Kendala: bahasa Jepang');
    expect(sswConstraintForCluster('E', declined).label).toBe('Kendala: shift malam, bahasa Jepang');
    expect(sswConstraintForCluster('F', declined).label).toBe('Kendala: shift malam, SIM, bahasa Jepang');

    const blank = { fisik: 'Ya', shift_malam: 'Ya', penempatan_daerah: null, sim: '', bahasa_jepang: 'Ya' };
    for (const cluster of SSW_CLUSTERS) {
      expect(sswConstraintForCluster(cluster.code, blank).label).toBe('Tidak ada');
    }
  });
});

describe('SSW worked example', () => {
  const base = {
    dimensions: [3, 3, 3, 3, 3, 3],
    choices: ['building_cleaning', 'construction', 'aviation'],
  };

  function scored(screens?: string[]): SswScore {
    const result = calculateSswScore(answersFor({ ...base, screens }));
    expect(isIncompleteScore(result)).toBe(false);
    if (!isSswScore(result)) throw new Error('expected a completed SSW score');
    return result;
  }

  it('ranks an all-3 profile with the A to F tie-break and compares choices at cluster level', () => {
    const result = scored();
    const expectedDifference = { A: 7, B: 6, C: 7, D: 6, E: 5, F: 4 };
    const expectedRank = { F: 1, E: 2, B: 3, D: 4, A: 5, C: 6 };

    for (const cluster of SSW_CLUSTERS) {
      const row = result.clusters[cluster.code];
      const difference = expectedDifference[cluster.code];
      expect(row.total_difference).toBe(difference);
      expect(row.match_percent).toBeCloseTo(100 - (difference / 24) * 100, 10);
      expect(row.rank_score).toBeCloseTo(row.match_percent - cluster.column / 1_000_000, 8);
      expect(row.rank).toBe(expectedRank[cluster.code]);
      expect(row.constraint).toBe('Tidak ada');
    }

    expect(result.top3.map((cluster) => cluster.code)).toEqual(['F', 'E', 'B']);
    expect(result.clusters.B.match_percent).toBe(result.clusters.D.match_percent);
    expect(result.clusters.B.match_display).toBe('75%');
    expect(result.clusters.D.match_display).toBe('75%');
    expect(result.clusters.F.match_display).toBe('83,3%');
    expect(result.clusters.E.match_display).toBe('79,2%');
    expect(result.clusters.A.match_display).toBe('70,8%');
    expect(result.clusters.C.match_display).toBe('70,8%');
    expect(result.clusters.B.rank_score).toBeGreaterThan(result.clusters.D.rank_score);

    expect(result.dimension_scores).toEqual(profile([3, 3, 3, 3, 3, 3]));
    expect(result.choices.map((choice) => choice.choice_status)).toEqual([
      'Masuk 3 teratas',
      'Di luar 3 teratas',
      'Masuk 3 teratas',
    ]);
    expect(result.choices[0].cluster_code).toBe('B');
    expect(result.choices[1].cluster_code).toBe('D');
    expect(result.choices[0].cluster_match_percent).toBe(result.choices[1].cluster_match_percent);
    expect(result.choices[2].cluster_rank).toBe(2);

    const model = sswReportModel('ssw', result);
    const visible = JSON.stringify(model);
    expect(model?.clusterLevelNote).toMatch(/level kluster/i);
    expect(model?.headline).toContain('F. Kendaraan & logistik (83,3%)');
    expect(visible).not.toMatch(/—|–|alifya|penyusun/i);
    expect(model?.choices[1].choice_status).toBe('Di luar 3 teratas');
  });

  it('keeps the same ranking when constraint answers change', () => {
    const clear = scored();
    const flagged = scored(['Tidak', 'Tidak', 'Tidak', 'Tidak', 'Tidak']);
    expect(flagged.top3.map((cluster) => cluster.code)).toEqual(clear.top3.map((cluster) => cluster.code));
    expect(flagged.clusters.A.match_percent).toBe(clear.clusters.A.match_percent);
    expect(flagged.clusters.A.rank).toBe(clear.clusters.A.rank);
    expect(flagged.clusters.D.constraint).toBe('Kendala: kesehatan fisik, penempatan daerah, bahasa Jepang');
    expect(flagged.clusters.B.constraint).toBe('Kendala: bahasa Jepang');
    expect(flagged.clusters.F.constraint).toBe('Kendala: kesehatan fisik, shift malam, SIM, bahasa Jepang');
  });

  it('scores a perfect cluster A profile at 100 percent and rank 1', () => {
    const result = calculateSswScore(
      answersFor({
        dimensions: [3, 5, 3, 1, 4, 5],
        choices: ['Nursing care (Kaigo)', 'Accommodation (hotel)', 'Building cleaning'],
      })
    );
    if (!isSswScore(result)) throw new Error('expected a completed score');
    expect(result.clusters.A.match_percent).toBe(100);
    expect(result.clusters.A.rank).toBe(1);
    expect(result.clusters.A.match_display).toBe('100%');
    expect(result.choices[0].choice_status).toBe('Masuk 3 teratas');
    expect(result.choices[0].cluster_code).toBe('A');
    expect(result.choices[2].field_code).toBe('building_cleaning');
  });
});

describe('SSW validation', () => {
  it('refuses a result until every part is complete and the three fields differ', () => {
    const missingItem = calculateSswScore(
      answersFor({
        dimensions: [3, 3, 3, 3, 3, 3],
        choices: ['aviation', 'railway', 'construction'],
        likertOverride: { 5: null },
      })
    );
    expect(isIncompleteScore(missingItem)).toBe(true);
    if (isIncompleteScore(missingItem)) expect(missingItem.missing).toContain(6);

    const missingScreens = calculateSswScore(
      answersFor({
        dimensions: [4, 4, 4, 4, 4, 4],
        screens: ['Ya', 'Ya', 'Ya', 'Ya', null],
        choices: ['aviation', 'railway', 'construction'],
      })
    );
    expect(isIncompleteScore(missingScreens)).toBe(true);
    if (isIncompleteScore(missingScreens)) expect(missingScreens.missing).toContain(17);

    const duplicate = calculateSswScore(
      answersFor({
        dimensions: [4, 4, 4, 4, 4, 4],
        choices: ['aviation', 'aviation', 'railway'],
      })
    );
    expect(isIncompleteScore(duplicate)).toBe(true);
    if (isIncompleteScore(duplicate)) expect(duplicate.missing).toEqual([18]);

    const named = calculateSswScore(
      answersFor({
        dimensions: [4, 4, 4, 4, 4, 4],
        choices: ['Aviation', 'Railway', 'Construction'],
      })
    );
    expect(isSswScore(named)).toBe(true);

    const unknown = calculateSswScore(
      answersFor({
        dimensions: [4, 4, 4, 4, 4, 4],
        choices: ['Pilot', 'Railway', 'Construction'],
      })
    );
    expect(isIncompleteScore(unknown)).toBe(true);
  });

  it('builds 18 questions and keeps user-facing copy free of an author credit', () => {
    const questions = buildSswQuestionDefinitions();
    expect(questions.map((question) => question.question_type)).toEqual([
      ...Array(12).fill('scale'),
      ...Array(5).fill('yes_no'),
      'ranked_choice',
    ]);
    expect(questions[0].question_data.options).toEqual(['1', '2', '3', '4', '5']);
    expect(questions[12].question_data.options).toEqual(['Ya', 'Tidak']);
    expect(questions[17].question_data.fields).toHaveLength(19);
    const copy = JSON.stringify(questions);
    expect(copy).not.toMatch(/alifya|penyusun/i);
    expect(copy).not.toMatch(/—|–/);
  });
});

describe('SSW migration seed', () => {
  it('matches the committed additive SQL', () => {
    const sql = readFileSync('db/migrations/0024_ssw_interest.sql', 'utf8');
    expect(sql).toBe(renderSswMigrationSql());
    expect(sql).not.toMatch(/\b(DROP|DELETE|RENAME|UPDATE|TRUNCATE)\b/i);
    expect(sql).toContain('ON CONFLICT (code) DO NOTHING');
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS');
    expect(sql).toContain('IF NOT EXISTS');
    expect(sql).toContain('WHERE NOT EXISTS');
    expect(sql).not.toMatch(/alifya|penyusun/i);
    for (const item of SSW_PART1_ITEMS) expect(sql).toContain(item.text);
    for (const item of SSW_SCREEN_ITEMS) expect(sql).toContain(item.text);
    for (const field of SSW_FIELDS) expect(sql).toContain(field.name);
    expect(formatSswPercent(79.1666666667)).toBe('79,2%');
  });
});
