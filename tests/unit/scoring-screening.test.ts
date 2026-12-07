import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderScreeningMigrationSql } from '@/db/screeningSeedSql';
import {
  BAT23_ITEMS,
  scoreSrqSymptomAreas,
  SRQ20_SYMPTOM_AREAS,
  SRQ20_UNASSIGNED_ITEMS,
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
  screeningWebModel,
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
    expect(categorizeSrq(7).label).toBe('Butuh Dukungan Praktisi');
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
    }

    const distressed = fill(SRQ20_ITEMS.length, 'TIDAK');
    for (let index = 0; index < 7; index += 1) distressed[String(index)] = 'YA';
    const referral = calculateSrq20Score(distressed);
    if (!isIncompleteScore(referral)) {
      expect(referral.total).toBe(7);
      expect(referral.category).toBe('kurang_sehat_mental');
      expect(referral.category_label).toBe('Butuh Dukungan Praktisi');
      expect(referral.critical_self_harm).toBe(false);
    }
  });

  it('groups Ya answers with the Iacoponi and Mari factors and leaves 3, 4, and 5 unassigned', () => {
    const covered = SRQ20_SYMPTOM_AREAS.flatMap((area) => [...area.items]);
    expect(new Set(covered).size).toBe(covered.length);
    expect([...covered].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1).filter((item) => !SRQ20_UNASSIGNED_ITEMS.includes(item as 3 | 4 | 5))
    );
    expect(SRQ20_SYMPTOM_AREAS.map((area) => area.key)).toEqual([
      'depressive_mood',
      'somatic',
      'decreased_energy',
      'depressive_thoughts',
    ]);
    expect(SRQ20_SYMPTOM_AREAS.some((area) => area.label.toLowerCase() === 'cemas')).toBe(false);

    const none = scoreSrqSymptomAreas([]);
    expect(none.map((area) => area.yes)).toEqual([0, 0, 0, 0]);
    expect(none.find((area) => area.key === 'decreased_energy')?.item_count).toBe(6);

    const mood = scoreSrqSymptomAreas([6, 9, 10]);
    expect(mood.find((area) => area.key === 'depressive_mood')).toMatchObject({ yes: 3, item_count: 3 });
    expect(mood.filter((area) => area.key !== 'depressive_mood').every((area) => area.yes === 0)).toBe(true);

    const answers = fill(SRQ20_ITEMS.length, 'TIDAK');
    answers['16'] = 'YA';
    answers['2'] = 'YA';
    answers['3'] = 'YA';
    const scored = calculateSrq20Score(answers);
    expect(isIncompleteScore(scored)).toBe(false);
    if (!isIncompleteScore(scored)) {
      expect(scored.total).toBe(3);
      expect(scored.category).toBe('sehat_mental');
      expect(scored.critical_self_harm).toBe(true);
      expect(scored.symptom_areas.find((area) => area.key === 'depressive_thoughts')).toMatchObject({ yes: 1, item_count: 4 });
      expect(scored.symptom_areas.every((area) => !area.items.includes(3) && !area.items.includes(4) && !area.items.includes(5))).toBe(true);
    }
  });

  it('keeps item 17 in the score but out of the report model', () => {
    const answers = fill(SRQ20_ITEMS.length, 'YA');
    const scored = calculateSrq20Score(answers);
    expect(isIncompleteScore(scored)).toBe(false);
    if (isIncompleteScore(scored)) return;
    expect(scored.total).toBe(20);
    expect(scored.critical_self_harm).toBe(true);
    const model = screeningWebModel('srq20', scored);
    const visible = JSON.stringify(model);
    expect(model?.critical).toBe(false);
    expect(model?.yesItems).toEqual([]);
    expect(model?.referral).toBeNull();
    expect(model?.headline).toContain('Butuh Dukungan Praktisi');
    expect(visible).not.toMatch(/butir 17|FLAG|mengakhiri hidup|Kurang Sehat/i);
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
