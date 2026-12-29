import {
  MATH_ENDURANCE_BLOCK_COUNT,
  MATH_ENDURANCE_BLOCK_DURATION_SEC,
  MATH_ENDURANCE_TOTAL_DURATION_SEC,
} from '@/lib/scoring/mathEndurance';

export type MathEnduranceSessionStatus = 'practice' | 'ready' | 'scored' | 'completed';

export function elapsedMs(startedAt: Date | string | number, now: Date | number = Date.now()): number {
  const start = typeof startedAt === 'number' ? startedAt : new Date(startedAt).getTime();
  const current = typeof now === 'number' ? now : now.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(current)) return 0;
  return Math.max(0, current - start);
}

/** 1-based block while the scored window is open. 11 means the 10 blocks have ended. */
export function scoredBlockAt(startedAt: Date | string | number, now: Date | number = Date.now()): number {
  const elapsed = elapsedMs(startedAt, now);
  if (elapsed >= MATH_ENDURANCE_TOTAL_DURATION_SEC * 1000) return MATH_ENDURANCE_BLOCK_COUNT + 1;
  return Math.floor(elapsed / (MATH_ENDURANCE_BLOCK_DURATION_SEC * 1000)) + 1;
}

export function remainingScoredMs(endsAt: Date | string | number, now: Date | number = Date.now()): number {
  const end = typeof endsAt === 'number' ? endsAt : new Date(endsAt).getTime();
  const current = typeof now === 'number' ? now : now.getTime();
  if (!Number.isFinite(end) || !Number.isFinite(current)) return 0;
  return Math.max(0, end - current);
}

export function scoredWindowEnded(endsAt: Date | string | number | null | undefined, now: Date | number = Date.now()): boolean {
  if (endsAt == null) return false;
  return remainingScoredMs(endsAt, now) <= 0;
}

export function blockRemainingMs(startedAt: Date | string | number, now: Date | number = Date.now()): number {
  const elapsed = elapsedMs(startedAt, now);
  if (elapsed >= MATH_ENDURANCE_TOTAL_DURATION_SEC * 1000) return 0;
  const intoBlock = elapsed % (MATH_ENDURANCE_BLOCK_DURATION_SEC * 1000);
  return MATH_ENDURANCE_BLOCK_DURATION_SEC * 1000 - intoBlock;
}
