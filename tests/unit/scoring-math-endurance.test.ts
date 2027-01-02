import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderMathEnduranceMigrationSql } from '@/db/mathEnduranceSeedSql';
import {
  MATH_ENDURANCE_ACCURACY_UNAVAILABLE,
  MATH_ENDURANCE_GUIDE_EXAMPLE_BLOCKS,
  calculateMathEnduranceScore,
  categorizeAccuracy,
  categorizeSlope,
  categorizeSpeed,
  categorizeStability,
  formatAccuracyDisplay,
  formatSlopeDisplay,
  formatSpeedDisplay,
  formatStabilityDisplay,
  lastDigitOfSum,
  matchCandidateTypes,
  mathEnduranceReportModel,
  populationStdev,
  scoreFromBlockTallies,
  type MathEnduranceBlockTally,
} from '@/lib/scoring/mathEndurance';
import { remainingScoredMs, scoredBlockAt, scoredPhaseAt, scoredWindowEnded } from '@/lib/mathEnduranceTiming';

function blocksFrom(correct: number[], wrong: number[]): MathEnduranceBlockTally[] {
  return correct.map((value, index) => ({
    block: index + 1,
    correct: value,
    wrong: wrong[index] ?? 0,
    answered: value + (wrong[index] ?? 0),
  }));
}

function constantBlocks(correct: number, wrong = 0): MathEnduranceBlockTally[] {
  return blocksFrom(Array(10).fill(correct), Array(10).fill(wrong));
}

describe('Math Endurance scoring', () => {
  it('matches the guide worked example and assigns no candidate type', () => {
    const score = scoreFromBlockTallies(MATH_ENDURANCE_GUIDE_EXAMPLE_BLOCKS);
    expect(score.total_correct).toBe(160);
    expect(score.total_answered).toBe(165);
    expect(score.speed).toBe(16);
    expect(score.accuracy).toBeCloseTo((160 / 165) * 100, 10);
    expect(score.stability).toBeCloseTo(Math.sqrt(1.8), 10);
    expect(score.slope).toBe(2);
    expect(formatSpeedDisplay(score.speed)).toBe('16,0');
    expect(formatAccuracyDisplay(score.accuracy)).toBe('97,0%');
    expect(formatStabilityDisplay(score.stability)).toBe('1,34');
    expect(formatSlopeDisplay(score.slope)).toBe('+2,0');
    expect(score.speed_category).toBe('Rata-rata');
    expect(score.accuracy_category).toBe('Sangat Teliti');
    expect(score.stability_category).toBe('Sangat Konsisten');
    expect(score.slope_category).toBe('Meningkat (Adaptif)');
    expect(score.candidate_types).toEqual([]);
  });

  it('uses the population standard deviation, not the sample formula', () => {
    const values = [14, 15, 16, 15, 15, 16, 17, 16, 17, 19];
    expect(populationStdev(values)).toBeCloseTo(Math.sqrt(1.8), 10);
    expect(populationStdev(values)).not.toBeCloseTo(Math.sqrt(18 / 9), 5);
  });

  it('answers a sum of 10 with 0 and a sum of 12 with 2', () => {
    expect(lastDigitOfSum(5, 5)).toBe(0);
    expect(lastDigitOfSum(6, 6)).toBe(2);
    expect(lastDigitOfSum(1, 2)).toBe(3);
  });

  it('scores recorded problems on the server and ignores empty or invalid answers', () => {
    const score = calculateMathEnduranceScore({
      answers: [
        { block: 1, a: 5, b: 5, answer: 0 },
        { block: 1, a: 6, b: 6, answer: 2 },
        { block: 1, a: 6, b: 6, answer: 12 },
        { block: 2, a: 1, b: 2, answer: 9 },
      ],
    });
    expect(score.blocks[0].correct).toBe(2);
    expect(score.blocks[0].wrong).toBe(0);
    expect(score.blocks[1].wrong).toBe(1);
    expect(score.total_answered).toBe(3);
  });

  it('categorises every speed, accuracy, stability, and slope boundary from unrounded values', () => {
    expect(categorizeSpeed(25)).toBe('Sangat Cepat');
    expect(categorizeSpeed(24.999)).toBe('Cepat');
    expect(categorizeSpeed(20)).toBe('Cepat');
    expect(categorizeSpeed(19.999)).toBe('Rata-rata');
    expect(categorizeSpeed(14)).toBe('Rata-rata');
    expect(categorizeSpeed(13.999)).toBe('Lambat');

    expect(categorizeAccuracy(95)).toBe('Sangat Teliti');
    expect(categorizeAccuracy(94.999)).toBe('Teliti');
    expect(categorizeAccuracy(90)).toBe('Teliti');
    expect(categorizeAccuracy(89.999)).toBe('Cukup Teliti');
    expect(categorizeAccuracy(80)).toBe('Cukup Teliti');
    expect(categorizeAccuracy(79.999)).toBe('Rawan Ceroboh');

    expect(categorizeStability(2.0)).toBe('Sangat Konsisten');
    expect(categorizeStability(2.0001)).toBe('Konsisten');
    expect(categorizeStability(4.0)).toBe('Konsisten');
    expect(categorizeStability(4.0001)).toBe('Fluktuatif');

    expect(categorizeSlope(2.0)).toBe('Meningkat (Adaptif)');
    expect(categorizeSlope(1.999)).toBe('Sangat Tahan Tekanan');
    expect(categorizeSlope(-1.5)).toBe('Sangat Tahan Tekanan');
    expect(categorizeSlope(-1.5001)).toBe('Rentan Kelelahan');
  });

  it('does not promote a displayed rounding across a category boundary', () => {
    const score = scoreFromBlockTallies(constantBlocks(24, 1));
    expect(score.speed).toBe(24);
    expect(formatSpeedDisplay(24.96)).toBe('25,0');
    expect(categorizeSpeed(24.96)).toBe('Cepat');
  });

  it('matches each candidate type and can show more than one', () => {
    expect(
      matchCandidateTypes({ speed: 20, accuracy: 90, stability: 1, slope: -1.5 }).map((item) => item.name)
    ).toEqual(['Cepat & Teliti']);
    expect(
      matchCandidateTypes({ speed: 20, accuracy: 79.9, stability: 1, slope: 0 }).map((item) => item.name)
    ).toEqual(['Cepat tapi Rawan Ceroboh']);
    expect(
      matchCandidateTypes({ speed: 13.9, accuracy: 95, stability: 1, slope: 0 }).map((item) => item.name)
    ).toEqual(['Lambat tapi Sangat Teliti']);
    expect(
      matchCandidateTypes({ speed: 16, accuracy: 90, stability: 4.01, slope: -1.51 }).map((item) => item.name)
    ).toEqual(['Fluktuatif & Rentan Kelelahan']);

    const both = matchCandidateTypes({ speed: 22, accuracy: 70, stability: 5, slope: -2 });
    expect(both.map((item) => item.name)).toEqual([
      'Cepat tapi Rawan Ceroboh',
      'Fluktuatif & Rentan Kelelahan',
    ]);
    expect(both[0].interpretation).toBe(
      'Sangat gesit, namun terburu-buru sehingga banyak melakukan kesalahan.'
    );
  });

  it('does not invent a candidate type when none of the four patterns match', () => {
    expect(matchCandidateTypes({ speed: 16, accuracy: 97, stability: 1.34, slope: 2 })).toEqual([]);
    expect(matchCandidateTypes({ speed: 18, accuracy: 85, stability: 3, slope: 0 })).toEqual([]);
  });

  it('handles zero answers without dividing by zero or treating accuracy as valid', () => {
    const score = scoreFromBlockTallies(constantBlocks(0, 0));
    expect(score.total_answered).toBe(0);
    expect(score.speed).toBe(0);
    expect(score.accuracy).toBeNull();
    expect(score.accuracy_available).toBe(false);
    expect(score.accuracy_category).toBeNull();
    expect(score.accuracy_display).toBe('Tidak tersedia');
    expect(score.interpretation).toContain(MATH_ENDURANCE_ACCURACY_UNAVAILABLE);
    expect(score.interpretation).toContain('Kecepatan Kerja adalah rata-rata jumlah soal yang dijawab benar per blok.');
    expect(score.candidate_types).toEqual([]);
    expect(Number.isFinite(score.stability)).toBe(true);
  });

  it('builds a report model without job-placement advice', () => {
    const scoring = scoreFromBlockTallies(MATH_ENDURANCE_GUIDE_EXAMPLE_BLOCKS);
    const model = mathEnduranceReportModel('math_endurance', scoring);
    expect(model?.title).toBe('Modified Endurance Test');
    expect(model?.indicators).toHaveLength(4);
    expect(model?.blocks).toHaveLength(10);
    const text = JSON.stringify(model);
    expect(text).not.toMatch(/Saran Penempatan/i);
    expect(text).not.toMatch(/administrasi, keuangan/i);
    expect(text).not.toMatch(/Kasir\/Teller/i);
    expect(model?.interpretation).toContain('Stabilitas Ritme adalah seberapa jauh jumlah benar tiap blok naik-turun');
    expect(model?.indicators[0].value).toBe('16,0 soal/blok');
  });
});

describe('Math Endurance timing', () => {
  it('keeps each block at 30 seconds and inserts a 5-second break after blocks 1-9', () => {
    const started = Date.parse('2026-12-29T00:00:00.000Z');
    const ends = started + 345_000;
    expect(scoredPhaseAt(started, started + 1_000, ends)).toMatchObject({ kind: 'block', block: 1 });
    expect(scoredPhaseAt(started, started + 29_999, ends)).toMatchObject({ kind: 'block', block: 1 });
    expect(scoredPhaseAt(started, started + 30_000, ends)).toMatchObject({ kind: 'break', afterBlock: 1, nextBlock: 2 });
    expect(scoredPhaseAt(started, started + 34_999, ends)).toMatchObject({ kind: 'break', afterBlock: 1 });
    expect(scoredPhaseAt(started, started + 35_000, ends)).toMatchObject({ kind: 'block', block: 2 });
    expect(scoredPhaseAt(started, started + 64_999, ends)).toMatchObject({ kind: 'block', block: 2 });
    expect(scoredPhaseAt(started, started + 65_000, ends)).toMatchObject({ kind: 'break', afterBlock: 2, nextBlock: 3 });
    for (let block = 1; block <= 9; block += 1) {
      const blockStart = started + (block - 1) * 35_000;
      expect(scoredPhaseAt(started, blockStart, ends)).toMatchObject({ kind: 'block', block });
      expect(scoredPhaseAt(started, blockStart + 29_999, ends)).toMatchObject({ kind: 'block', block });
      expect(scoredPhaseAt(started, blockStart + 30_000, ends)).toMatchObject({
        kind: 'break',
        afterBlock: block,
        nextBlock: block + 1,
      });
      expect(scoredPhaseAt(started, blockStart + 34_999, ends)).toMatchObject({ kind: 'break', afterBlock: block });
    }
    expect(scoredPhaseAt(started, started + 315_000, ends)).toMatchObject({ kind: 'block', block: 10 });
    expect(scoredPhaseAt(started, started + 344_999, ends)).toMatchObject({ kind: 'block', block: 10 });
    expect(scoredPhaseAt(started, started + 345_000, ends)).toMatchObject({ kind: 'ended' });
    expect(scoredBlockAt(started, started + 30_000, ends)).toBe(0);
    expect(remainingScoredMs(ends, started + 120_000)).toBe(225_000);
    expect(scoredWindowEnded(ends, ends)).toBe(true);
  });

  it('keeps a legacy continuous session on the earlier 5-minute timeline', () => {
    const started = Date.parse('2026-12-29T00:00:00.000Z');
    const ends = started + 300_000;
    expect(scoredBlockAt(started, started + 30_000, ends)).toBe(2);
    expect(scoredPhaseAt(started, started + 30_000, ends)).toMatchObject({ kind: 'block', block: 2 });
    expect(scoredBlockAt(started, started + 300_000, ends)).toBe(11);
  });

  it('resumes a break with the true remaining time and grants no extra time', () => {
    const started = Date.parse('2026-12-29T00:00:00.000Z');
    const ends = started + 345_000;
    const phase = scoredPhaseAt(started, started + 32_000, ends);
    expect(phase).toMatchObject({ kind: 'break', afterBlock: 1, remainingMs: 3_000 });
    expect(remainingScoredMs(ends, started + 32_000)).toBe(313_000);
  });
});

describe('Math Endurance migration seed', () => {
  it('matches the committed additive SQL', () => {
    const sql = readFileSync('db/migrations/0025_math_endurance.sql', 'utf8');
    expect(sql).toBe(renderMathEnduranceMigrationSql());
    expect(sql.replace(/ON DELETE CASCADE/g, '')).not.toMatch(/\b(DROP|DELETE|RENAME|UPDATE|TRUNCATE)\b/i);
    expect(sql).toContain('ON CONFLICT (code) DO NOTHING');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS math_endurance_sessions');
    expect(sql).toContain('30000.00');
    expect(sql).toContain('math_endurance');
  });

  it('updates only Math Endurance rows for the break schedule', () => {
    const sql = readFileSync('db/migrations/0027_math_endurance_breaks.sql', 'utf8');
    expect(sql).toContain("WHERE code = 'math_endurance'");
    expect(sql).toContain('duration_sec = 345');
    expect(sql).toContain('jeda 5 detik');
    expect(sql.replace(/ON DELETE CASCADE/g, '')).not.toMatch(/\b(DROP|DELETE|RENAME|TRUNCATE)\b/i);
    expect(sql).not.toContain('0025_math_endurance');
  });
});
