import {
  MATH_ENDURANCE_BLOCK_COUNT,
  MATH_ENDURANCE_BLOCK_DURATION_SEC,
  MATH_ENDURANCE_BREAK_DURATION_SEC,
  MATH_ENDURANCE_LEGACY_DURATION_SEC,
  MATH_ENDURANCE_TOTAL_DURATION_SEC,
} from '@/lib/scoring/mathEndurance';

export type MathEnduranceSessionStatus = 'practice' | 'ready' | 'scored' | 'completed';

export type MathEndurancePhase =
  | { kind: 'block'; block: number; remainingMs: number }
  | { kind: 'break'; afterBlock: number; nextBlock: number; remainingMs: number }
  | { kind: 'ended'; remainingMs: 0 };

const BLOCK_MS = MATH_ENDURANCE_BLOCK_DURATION_SEC * 1000;
const BREAK_MS = MATH_ENDURANCE_BREAK_DURATION_SEC * 1000;
const CYCLE_MS = BLOCK_MS + BREAK_MS;

function timeMs(value: Date | string | number): number {
  if (typeof value === 'number') return value;
  return new Date(value).getTime();
}

export function elapsedMs(startedAt: Date | string | number, now: Date | number = Date.now()): number {
  const start = timeMs(startedAt);
  const current = typeof now === 'number' ? now : now.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(current)) return 0;
  return Math.max(0, current - start);
}

/** Old in-flight sessions keep the continuous 5-minute window. New sessions include 9 breaks. */
export function sessionUsesBreaks(
  startedAt: Date | string | number | null | undefined,
  endsAt: Date | string | number | null | undefined
): boolean {
  if (startedAt == null || endsAt == null) return true;
  const duration = timeMs(endsAt) - timeMs(startedAt);
  if (!Number.isFinite(duration) || duration <= 0) return true;
  return Math.abs(duration - MATH_ENDURANCE_TOTAL_DURATION_SEC * 1000) <= Math.abs(duration - MATH_ENDURANCE_LEGACY_DURATION_SEC * 1000);
}

export function scoredDurationMs(
  startedAt: Date | string | number | null | undefined,
  endsAt: Date | string | number | null | undefined
): number {
  return sessionUsesBreaks(startedAt, endsAt)
    ? MATH_ENDURANCE_TOTAL_DURATION_SEC * 1000
    : MATH_ENDURANCE_LEGACY_DURATION_SEC * 1000;
}

export function scoredPhaseAt(
  startedAt: Date | string | number,
  now: Date | number = Date.now(),
  endsAt?: Date | string | number | null
): MathEndurancePhase {
  const elapsed = elapsedMs(startedAt, now);
  const usesBreaks = sessionUsesBreaks(startedAt, endsAt ?? null);
  const totalMs = usesBreaks ? MATH_ENDURANCE_TOTAL_DURATION_SEC * 1000 : MATH_ENDURANCE_LEGACY_DURATION_SEC * 1000;
  if (elapsed >= totalMs) return { kind: 'ended', remainingMs: 0 };

  if (!usesBreaks) {
    const block = Math.floor(elapsed / BLOCK_MS) + 1;
    return { kind: 'block', block, remainingMs: BLOCK_MS - (elapsed % BLOCK_MS) };
  }

  const cycleIndex = Math.floor(elapsed / CYCLE_MS);
  const intoCycle = elapsed % CYCLE_MS;
  if (cycleIndex >= MATH_ENDURANCE_BLOCK_COUNT) return { kind: 'ended', remainingMs: 0 };
  if (intoCycle < BLOCK_MS || cycleIndex === MATH_ENDURANCE_BLOCK_COUNT - 1) {
    return { kind: 'block', block: cycleIndex + 1, remainingMs: BLOCK_MS - intoCycle };
  }
  return {
    kind: 'break',
    afterBlock: cycleIndex + 1,
    nextBlock: cycleIndex + 2,
    remainingMs: CYCLE_MS - intoCycle,
  };
}

/** 1-based block while a scored block is open. 11 means the session window has ended. 0 means a break. */
export function scoredBlockAt(
  startedAt: Date | string | number,
  now: Date | number = Date.now(),
  endsAt?: Date | string | number | null
): number {
  const phase = scoredPhaseAt(startedAt, now, endsAt);
  if (phase.kind === 'ended') return MATH_ENDURANCE_BLOCK_COUNT + 1;
  if (phase.kind === 'break') return 0;
  return phase.block;
}

export function remainingScoredMs(endsAt: Date | string | number, now: Date | number = Date.now()): number {
  const end = timeMs(endsAt);
  const current = typeof now === 'number' ? now : now.getTime();
  if (!Number.isFinite(end) || !Number.isFinite(current)) return 0;
  return Math.max(0, end - current);
}

export function scoredWindowEnded(endsAt: Date | string | number | null | undefined, now: Date | number = Date.now()): boolean {
  if (endsAt == null) return false;
  return remainingScoredMs(endsAt, now) <= 0;
}

export function blockRemainingMs(
  startedAt: Date | string | number,
  now: Date | number = Date.now(),
  endsAt?: Date | string | number | null
): number {
  const phase = scoredPhaseAt(startedAt, now, endsAt);
  return phase.kind === 'block' ? phase.remainingMs : 0;
}
