import {
  isValidOperand,
  parseAnswerDigit,
  type MathEnduranceProblem,
  type MathEnduranceRecordedAnswer,
} from '@/lib/scoring/mathEndurance';
import { scoredPhaseAt } from '@/lib/mathEnduranceTiming';

/** Problems issued up front so the next item can appear without waiting for the network. */
export const MATH_ENDURANCE_ISSUED_PROBLEM_COUNT = 4000;

/**
 * After the scored window ends, in-flight answers may still arrive.
 * Answers entered after the end are rejected even inside this grace.
 */
export const MATH_ENDURANCE_LATE_GRACE_MS = 20_000;

/** Client clocks may run slightly ahead. Anything further in the future is rejected. */
export const MATH_ENDURANCE_FUTURE_SKEW_MS = 2_000;

/**
 * An answer may arrive this long after the client says it was entered.
 * Covers a brief offline period. A later arrival is rejected so a backdated
 * timestamp cannot be replayed long after the fact.
 */
export const MATH_ENDURANCE_MAX_TRANSIT_MS = 90_000;

export interface IncomingScoredAnswer {
  seq: number;
  a: number;
  b: number;
  answer: number;
  entered_at: string;
}

export interface AnswerAcceptResult {
  answers: MathEnduranceRecordedAnswer[];
  accepted: number[];
  duplicates: number[];
  rejected: Array<{ seq: number; reason: string }>;
}

function timeMs(value: string | number | Date): number {
  if (typeof value === 'number') return value;
  return new Date(value).getTime();
}

/**
 * Bound a client entered_at against the server clock and the scored window.
 * The block is then derived from this bounded time, not from arrival time.
 *
 * Trade-off: the server trusts the client timestamp only inside these bounds.
 * A participant can shift an answer by at most the transit window, and cannot
 * place it after the test end or more than 2 seconds in the future.
 */
export function boundEnteredAt(
  enteredAt: unknown,
  serverNow: number,
  startedAt: number,
  endsAt: number
): { ok: true; enteredMs: number } | { ok: false; reason: string } {
  if (typeof enteredAt !== 'string' && typeof enteredAt !== 'number') {
    return { ok: false, reason: 'missing_timestamp' };
  }
  const enteredMs = typeof enteredAt === 'number' ? enteredAt : Date.parse(String(enteredAt));
  if (!Number.isFinite(enteredMs)) return { ok: false, reason: 'invalid_timestamp' };
  if (enteredMs > serverNow + MATH_ENDURANCE_FUTURE_SKEW_MS) return { ok: false, reason: 'future_timestamp' };
  if (enteredMs < startedAt) return { ok: false, reason: 'before_start' };
  if (enteredMs > endsAt) return { ok: false, reason: 'after_end' };
  if (serverNow - enteredMs > MATH_ENDURANCE_MAX_TRANSIT_MS) return { ok: false, reason: 'stale_timestamp' };
  if (serverNow > endsAt + MATH_ENDURANCE_LATE_GRACE_MS) return { ok: false, reason: 'grace_elapsed' };
  return { ok: true, enteredMs };
}

export function readIncomingAnswers(raw: unknown): IncomingScoredAnswer[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : [];
  const out: IncomingScoredAnswer[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const seq = Number(row.seq);
    const a = Number(row.a);
    const b = Number(row.b);
    const answer = parseAnswerDigit(row.answer);
    if (!Number.isInteger(seq) || seq < 1 || answer == null) continue;
    if (!isValidOperand(a) || !isValidOperand(b)) continue;
    out.push({
      seq,
      a,
      b,
      answer,
      entered_at: typeof row.entered_at === 'string' ? row.entered_at : '',
    });
  }
  return out;
}

export function applyScoredAnswers(input: {
  issued: MathEnduranceProblem[];
  existing: MathEnduranceRecordedAnswer[];
  incoming: IncomingScoredAnswer[];
  startedAt: string | number;
  endsAt: string | number;
  serverNow: number;
}): AnswerAcceptResult {
  const startedAt = timeMs(input.startedAt);
  const endsAt = timeMs(input.endsAt);
  const bySeq = new Map<number, MathEnduranceRecordedAnswer>();
  for (const answer of input.existing) {
    if (answer.seq) bySeq.set(answer.seq, answer);
  }

  const accepted: number[] = [];
  const duplicates: number[] = [];
  const rejected: Array<{ seq: number; reason: string }> = [];

  const ordered = [...input.incoming].sort((left, right) => left.seq - right.seq);
  for (const item of ordered) {
    if (bySeq.has(item.seq)) {
      duplicates.push(item.seq);
      continue;
    }
    const issued = input.issued[item.seq - 1];
    if (!issued || issued.a !== item.a || issued.b !== item.b) {
      rejected.push({ seq: item.seq, reason: 'problem_mismatch' });
      continue;
    }
    const bounded = boundEnteredAt(item.entered_at, input.serverNow, startedAt, endsAt);
    if (!bounded.ok) {
      rejected.push({ seq: item.seq, reason: bounded.reason });
      continue;
    }
    const phase = scoredPhaseAt(startedAt, bounded.enteredMs, endsAt);
    if (phase.kind === 'break') {
      rejected.push({ seq: item.seq, reason: 'during_break' });
      continue;
    }
    if (phase.kind !== 'block') {
      rejected.push({ seq: item.seq, reason: 'outside_blocks' });
      continue;
    }
    const block = phase.block;
    const recorded: MathEnduranceRecordedAnswer = {
      seq: item.seq,
      block,
      a: item.a,
      b: item.b,
      answer: item.answer,
      answered_at: new Date(bounded.enteredMs).toISOString(),
      entered_at: new Date(bounded.enteredMs).toISOString(),
      received_at: new Date(input.serverNow).toISOString(),
    };
    bySeq.set(item.seq, recorded);
    accepted.push(item.seq);
  }

  const answers = [...bySeq.values()].sort((left, right) => (left.seq || 0) - (right.seq || 0));
  return { answers, accepted, duplicates, rejected };
}

export function missingSeqs(answers: MathEnduranceRecordedAnswer[], lastSeq: number): number[] {
  if (!Number.isInteger(lastSeq) || lastSeq < 1) return [];
  const have = new Set(answers.map((answer) => answer.seq).filter((seq): seq is number => Number.isInteger(seq)));
  const missing: number[] = [];
  for (let seq = 1; seq <= lastSeq; seq += 1) {
    if (!have.has(seq)) missing.push(seq);
  }
  return missing;
}

export function graceElapsed(endsAt: string | number, serverNow: number): boolean {
  return serverNow >= timeMs(endsAt) + MATH_ENDURANCE_LATE_GRACE_MS;
}
