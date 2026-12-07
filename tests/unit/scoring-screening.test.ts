import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderScreeningMigrationSql } from '@/db/screeningSeedSql';
import {
  BAT23_ITEMS,
  calculateBat23Score,
  calculateDass42Score,
  calculateHamaScore,
  calculateSrq20Score,
  categorizeBat,
  categorizeDass,
  categorizeHama,
  categorizeSrq,
  DASS42_ITEMS,
  HAMA_ITEMS,
  isIncompleteScore,
  isSrqCriticalSelection,
  SCREENING_DISCLAIMER,
  SRQ20_ITEMS,
  applyCriticalSelfHarmFlags,
} from '@/lib/scoring/screening';

function fill(count: number, value: string | number): Record<string, string | number> {
  const answers: Record<string, string | number> = {};
  for (let index = 0; index < count; index += 1) answers[String(index)] = value;
  return answers;
}

describe('BAT-23 norms', () => {
  it('keeps 1.60 in rendah and 1.61 in rata-rata', () => {
    expect(categorizeBat('total', 1.6).key).toBe('rendah');
    expect(categorizeBat('total', 1.6).label).toBe('Rendah');
    expect(categorizeBat('total', 1.61).key).toBe('rata_rata');
  });

  it('averages every item and does not treat a blank as zero', () => {
    const answers = fill(BAT23_ITEMS.length, 'Selalu');
    delete answers['4'];
    const missing = calculateBat23Score(answers);
    expect(isIncompleteScore(missing)).toBe(true);
    if (isIncompleteScore(missing)) expect(missing.missing).toEqual([5]);

    const scored = calculateBat23Score(fill(BAT23_ITEMS.length, 2));
    expect(isIncompleteScore(scored)).toBe(false);
    if (!isIncompleteScore(scored)) {
      expect(scored.total).toBe(2);
      expect(scored.category).toBe('rata_rata');
      expect(scored.aspects.exhaustion.score).toBe(2);
      expect(scored.disclaimer).toBe(SCREENING_DISCLAIMER);
    }
  });
});

describe('DASS-42 norms', () => {
  it('puts anxiety 7 in normal and 8 in ringan', () => {
    expect(categorizeDass('anxiety', 7).key).toBe('normal');
    expect(categorizeDass('anxiety', 8).key).toBe('ringan');
  });

  it('sums each aspect instead of averaging', () => {
    const scored = calculateDass42Score(fill(DASS42_ITEMS.length, 'Kadang-kadang'));
    expect(isIncompleteScore(scored)).toBe(false);
    if (!isIncompleteScore(scored)) {
      expect(scored.aspects.anxiety.score).toBe(14);
      expect(scored.aspects.depression.score).toBe(14);
      expect(scored.aspects.stress.score).toBe(14);
      expect(scored.total).toBe(42);
      expect(scored.aspects.anxiety.category).toBe('sedang');
    }
  });
});

describe('HAM-A norms', () => {
  it('puts total 17 in ringan and 18 in ringan hingga sedang', () => {
    expect(categorizeHama(17).key).toBe('ringan');
    expect(categorizeHama(18).key).toBe('ringan_sedang');
    expect(categorizeHama(18).label).toContain('Ringan hingga sedang');
  });

  it('scores the clinician total and percentage, with MA/SA as pattern only', () => {
    const answers = fill(HAMA_ITEMS.length, 1);
    const scored = calculateHamaScore(answers);
    expect(isIncompleteScore(scored)).toBe(false);
    if (!isIncompleteScore(scored)) {
      expect(scored.total).toBe(14);
      expect(scored.percentage).toBeCloseTo((14 / 56) * 100);
      expect(scored.aspects.MA.category).toBeUndefined();
      expect(scored.aspects.SA.category).toBeUndefined();
      expect(scored.aspects.MA.score + scored.aspects.SA.score).toBe(14);
    }
  });
});

describe('SRQ-20', () => {
  it('puts 6 in sehat mental and 7 in kurang sehat mental', () => {
    expect(categorizeSrq(6).label).toBe('Sehat Mental');
    expect(categorizeSrq(7).label).toBe('Kurang Sehat Mental');
  });

  it('does not auto-zero a blank answer', () => {
    const answers = fill(SRQ20_ITEMS.length, 'TIDAK');
    delete answers['0'];
    const missing = calculateSrq20Score(answers);
    expect(isIncompleteScore(missing)).toBe(true);
    if (isIncompleteScore(missing)) expect(missing.missing).toContain(1);
  });

  it('flags item 17 as soon as it is answered Ya and lists every Ya item', () => {
    expect(isSrqCriticalSelection(16, 'YA')).toBe(true);
    expect(isSrqCriticalSelection(16, 'TIDAK')).toBe(false);
    expect(isSrqCriticalSelection(15, 'YA')).toBe(false);

    const answers = fill(SRQ20_ITEMS.length, 'TIDAK');
    answers['16'] = 'YA';
    answers['0'] = 'Ya';
    const scored = calculateSrq20Score(answers);
    expect(isIncompleteScore(scored)).toBe(false);
    if (!isIncompleteScore(scored)) {
      expect(scored.total).toBe(2);
      expect(scored.category).toBe('sehat_mental');
      expect(scored.critical_self_harm).toBe(true);
      expect(scored.critical_flag).toBe('critical_self_harm');
      expect(scored.yes_items.map((item) => item.number)).toEqual([1, 17]);
      expect(scored.referral_note).toBeNull();
    }

    const distressed = fill(SRQ20_ITEMS.length, 'TIDAK');
    for (let index = 0; index < 7; index += 1) distressed[String(index)] = 'YA';
    const referral = calculateSrq20Score(distressed);
    if (!isIncompleteScore(referral)) {
      expect(referral.total).toBe(7);
      expect(referral.category).toBe('kurang_sehat_mental');
      expect(referral.referral_note).toMatch(/asesmen lanjutan/);
      expect(referral.critical_self_harm).toBe(false);
    }
  });

  it('keeps the red flag from the alert record even when the stored answer is no longer Ya', () => {
    const results = applyCriticalSelfHarmFlags(
      [{ participant_id: 9, test_code: 'srq20', scoring_data: { critical_self_harm: false, total: 1 } }],
      [{ participant_id: 9, flag_code: 'critical_self_harm' }]
    );
    const scoring = results[0].scoring_data as unknown as { critical_self_harm: boolean; critical_item_number: number };
    expect(scoring.critical_self_harm).toBe(true);
    expect(scoring.critical_item_number).toBe(17);
  });
});

describe('screening migration seed', () => {
  it('matches the committed additive SQL and keeps every item verbatim', () => {
    const sql = readFileSync('db/migrations/0022_screening_instruments.sql', 'utf8');
    expect(sql).toBe(renderScreeningMigrationSql());
    expect(sql).not.toMatch(/\bDROP\b|\bRENAME\b|\bUPDATE\b/i);
    for (const item of [...BAT23_ITEMS, ...DASS42_ITEMS, ...HAMA_ITEMS, ...SRQ20_ITEMS]) {
      expect(sql).toContain(item.text);
    }
  });
});
