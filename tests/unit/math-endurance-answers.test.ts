import { describe, expect, it } from 'vitest';
import {
  MATH_ENDURANCE_LATE_GRACE_MS,
  applyScoredAnswers,
  boundEnteredAt,
  missingSeqs,
} from '@/lib/mathEnduranceAnswers';

const started = Date.parse('2026-12-29T00:00:00.000Z');
const ends = started + 345_000;
const issued = [
  { a: 1, b: 2 },
  { a: 3, b: 4 },
  { a: 5, b: 5 },
  { a: 6, b: 6 },
];

describe('Math Endurance answer intake', () => {
  it('keeps answers in sequence order even when they arrive out of order', () => {
    const result = applyScoredAnswers({
      issued,
      existing: [],
      incoming: [
        { seq: 2, a: 3, b: 4, answer: 7, entered_at: new Date(started + 2_000).toISOString() },
        { seq: 1, a: 1, b: 2, answer: 3, entered_at: new Date(started + 1_000).toISOString() },
      ],
      startedAt: started,
      endsAt: ends,
      serverNow: started + 3_000,
    });
    expect(result.answers.map((answer) => answer.seq)).toEqual([1, 2]);
    expect(result.accepted).toEqual([1, 2]);
  });

  it('ignores a duplicate sequence so a retry cannot count twice', () => {
    const first = applyScoredAnswers({
      issued,
      existing: [],
      incoming: [{ seq: 1, a: 1, b: 2, answer: 3, entered_at: new Date(started + 1_000).toISOString() }],
      startedAt: started,
      endsAt: ends,
      serverNow: started + 1_500,
    });
    const second = applyScoredAnswers({
      issued,
      existing: first.answers,
      incoming: [{ seq: 1, a: 1, b: 2, answer: 3, entered_at: new Date(started + 1_000).toISOString() }],
      startedAt: started,
      endsAt: ends,
      serverNow: started + 2_000,
    });
    expect(second.answers).toHaveLength(1);
    expect(second.duplicates).toEqual([1]);
  });

  it('rejects an answer whose entry time falls inside a break', () => {
    const result = applyScoredAnswers({
      issued,
      existing: [],
      incoming: [{ seq: 1, a: 1, b: 2, answer: 3, entered_at: new Date(started + 32_000).toISOString() }],
      startedAt: started,
      endsAt: ends,
      serverNow: started + 32_400,
    });
    expect(result.answers).toHaveLength(0);
    expect(result.rejected).toEqual([{ seq: 1, reason: 'during_break' }]);
  });

  it('counts a late answer in the block where it was entered', () => {
    const entered = started + 29_500;
    const received = started + 32_000;
    const result = applyScoredAnswers({
      issued,
      existing: [],
      incoming: [{ seq: 1, a: 1, b: 2, answer: 3, entered_at: new Date(entered).toISOString() }],
      startedAt: started,
      endsAt: ends,
      serverNow: received,
    });
    expect(result.answers[0].block).toBe(1);
  });

  it('accepts an answer entered just before the test ends and received during the grace window', () => {
    const entered = ends - 200;
    const received = ends + 1_500;
    expect(entered).toBeGreaterThan(started + 315_000);
    const result = applyScoredAnswers({
      issued,
      existing: [],
      incoming: [{ seq: 3, a: 5, b: 5, answer: 0, entered_at: new Date(entered).toISOString() }],
      startedAt: started,
      endsAt: ends,
      serverNow: received,
    });
    expect(result.answers[0].block).toBe(10);
    expect(result.rejected).toEqual([]);
  });

  it('rejects tampered and out-of-range timestamps', () => {
    expect(boundEnteredAt('not-a-date', started + 1_000, started, ends).ok).toBe(false);
    expect(boundEnteredAt(new Date(started - 5_000).toISOString(), started + 1_000, started, ends)).toMatchObject({
      ok: false,
      reason: 'before_start',
    });
    expect(boundEnteredAt(new Date(ends + 1_000).toISOString(), ends + 2_000, started, ends)).toMatchObject({
      ok: false,
      reason: 'after_end',
    });
    expect(boundEnteredAt(new Date(started + 20_000).toISOString(), started + 1_000, started, ends)).toMatchObject({
      ok: false,
      reason: 'future_timestamp',
    });
    expect(
      boundEnteredAt(new Date(ends - 1_000).toISOString(), ends + MATH_ENDURANCE_LATE_GRACE_MS + 1, started, ends)
    ).toMatchObject({ ok: false, reason: 'grace_elapsed' });
  });

  it('reports missing sequences before completion', () => {
    expect(missingSeqs([{ seq: 1, block: 1, a: 1, b: 2, answer: 3 }], 3)).toEqual([2, 3]);
  });
});
