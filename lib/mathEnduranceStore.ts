import { randomInt } from 'crypto';
import { sql } from '@/lib/neon';
import {
  MATH_ENDURANCE_PRACTICE_COUNT,
  MATH_ENDURANCE_TEST_CODE,
  MATH_ENDURANCE_TOTAL_DURATION_SEC,
  calculateMathEnduranceScore,
  lastDigitOfSum,
  parseAnswerDigit,
  type MathEnduranceProblem,
  type MathEnduranceRecordedAnswer,
  type MathEnduranceScore,
} from '@/lib/scoring/mathEndurance';
import {
  blockRemainingMs,
  remainingScoredMs,
  scoredBlockAt,
  scoredWindowEnded,
  type MathEnduranceSessionStatus,
} from '@/lib/mathEnduranceTiming';

export interface MathEndurancePublicProblem {
  a: number;
  b: number;
}

export interface MathEnduranceSessionView {
  status: MathEnduranceSessionStatus;
  practice_index: number;
  practice_count: number;
  problem: MathEndurancePublicProblem | null;
  current_block: number | null;
  remaining_ms: number;
  block_remaining_ms: number;
  server_now: string;
  scored_started_at: string | null;
  scored_ends_at: string | null;
  completed: boolean;
  practice_feedback: { correct: boolean; expected: number } | null;
}

interface SessionRow {
  id: number;
  participant_id: number;
  test_id: number;
  status: MathEnduranceSessionStatus;
  practice_index: number;
  practice_problems: MathEnduranceProblem[];
  practice_answers: Array<{ answer: number; correct: boolean }>;
  scored_started_at: string | null;
  scored_ends_at: string | null;
  current_problem: (MathEnduranceProblem & { block?: number }) | null;
  answers: MathEnduranceRecordedAnswer[];
  completed_at: string | null;
}

function generateProblem(): MathEnduranceProblem {
  return { a: randomInt(1, 10), b: randomInt(1, 10) };
}

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function asProblem(value: unknown): (MathEnduranceProblem & { block?: number }) | null {
  if (!value) return null;
  const raw = typeof value === 'string' ? JSON.parse(value) : value;
  if (!raw || typeof raw !== 'object') return null;
  const a = Number((raw as MathEnduranceProblem).a);
  const b = Number((raw as MathEnduranceProblem).b);
  if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
  const block = Number((raw as { block?: number }).block);
  return Number.isInteger(block) ? { a, b, block } : { a, b };
}

function asDateString(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeRow(row: Record<string, unknown>): SessionRow {
  const status = String(row.status || 'practice') as MathEnduranceSessionStatus;
  return {
    id: Number(row.id),
    participant_id: Number(row.participant_id),
    test_id: Number(row.test_id),
    status,
    practice_index: Number(row.practice_index || 0),
    practice_problems: asArray<MathEnduranceProblem>(row.practice_problems),
    practice_answers: asArray(row.practice_answers),
    scored_started_at: asDateString(row.scored_started_at),
    scored_ends_at: asDateString(row.scored_ends_at),
    current_problem: asProblem(row.current_problem),
    answers: asArray<MathEnduranceRecordedAnswer>(row.answers),
    completed_at: asDateString(row.completed_at),
  };
}

async function loadSession(participantId: number, testId: number): Promise<SessionRow | null> {
  const rows = await sql`
    SELECT * FROM math_endurance_sessions
    WHERE participant_id = ${participantId} AND test_id = ${testId}
    LIMIT 1
  `;
  return rows[0] ? normalizeRow(rows[0]) : null;
}

async function saveSession(row: SessionRow): Promise<SessionRow> {
  const updated = await sql`
    UPDATE math_endurance_sessions
    SET status = ${row.status},
        practice_index = ${row.practice_index},
        practice_problems = ${JSON.stringify(row.practice_problems)}::jsonb,
        practice_answers = ${JSON.stringify(row.practice_answers)}::jsonb,
        scored_started_at = ${row.scored_started_at},
        scored_ends_at = ${row.scored_ends_at},
        current_problem = ${row.current_problem ? JSON.stringify(row.current_problem) : null}::jsonb,
        answers = ${JSON.stringify(row.answers)}::jsonb,
        completed_at = ${row.completed_at},
        updated_at = NOW()
    WHERE id = ${row.id}
    RETURNING *
  `;
  return normalizeRow(updated[0]);
}

function publicProblem(problem: MathEnduranceProblem | null): MathEndurancePublicProblem | null {
  if (!problem) return null;
  return { a: problem.a, b: problem.b };
}

function viewFromRow(
  row: SessionRow,
  now = Date.now(),
  practiceFeedback: MathEnduranceSessionView['practice_feedback'] = null
): MathEnduranceSessionView {
  const scored = row.status === 'scored' || row.status === 'completed';
  const remaining = row.scored_ends_at ? remainingScoredMs(row.scored_ends_at, now) : 0;
  const currentBlock =
    row.status === 'scored' && row.scored_started_at ? scoredBlockAt(row.scored_started_at, now) : null;
  const blockRemaining =
    row.status === 'scored' && row.scored_started_at ? blockRemainingMs(row.scored_started_at, now) : 0;

  return {
    status: row.status,
    practice_index: row.practice_index,
    practice_count: MATH_ENDURANCE_PRACTICE_COUNT,
    problem:
      row.status === 'practice' || row.status === 'scored' ? publicProblem(row.current_problem) : null,
    current_block: currentBlock && currentBlock <= 10 ? currentBlock : currentBlock === 11 ? 10 : null,
    remaining_ms: scored ? remaining : 0,
    block_remaining_ms: row.status === 'scored' ? blockRemaining : 0,
    server_now: new Date(now).toISOString(),
    scored_started_at: row.scored_started_at,
    scored_ends_at: row.scored_ends_at,
    completed: row.status === 'completed',
    practice_feedback: practiceFeedback,
  };
}

async function persistResult(participantId: number, testId: number, answers: MathEnduranceRecordedAnswer[]): Promise<MathEnduranceScore> {
  const scoring = calculateMathEnduranceScore({ answers });
  await sql`
    INSERT INTO test_results (participant_id, test_id, raw_answers, scoring_data)
    VALUES (${participantId}, ${testId}, ${JSON.stringify({ answers })}::jsonb, ${JSON.stringify(scoring)}::jsonb)
    ON CONFLICT (participant_id, test_id)
    DO UPDATE SET raw_answers = ${JSON.stringify({ answers })}::jsonb, scoring_data = ${JSON.stringify(scoring)}::jsonb
  `;
  return scoring;
}

async function finalizeIfNeeded(row: SessionRow, now = Date.now()): Promise<SessionRow> {
  if (row.status === 'completed') return row;
  if (row.status !== 'scored' || !row.scored_ends_at) return row;
  if (!scoredWindowEnded(row.scored_ends_at, now)) return row;
  const completed: SessionRow = {
    ...row,
    status: 'completed',
    current_problem: null,
    completed_at: new Date(now).toISOString(),
  };
  const saved = await saveSession(completed);
  await persistResult(saved.participant_id, saved.test_id, saved.answers);
  return saved;
}

async function ensureCurrentProblem(row: SessionRow, now = Date.now()): Promise<SessionRow> {
  if (row.status === 'practice') {
    if (row.current_problem) return row;
    const problem = generateProblem();
    const problems = [...row.practice_problems, problem];
    return saveSession({ ...row, current_problem: problem, practice_problems: problems });
  }
  if (row.status !== 'scored' || !row.scored_started_at) return row;
  const block = scoredBlockAt(row.scored_started_at, now);
  if (block > 10) return row;
  if (row.current_problem && row.current_problem.block === block) return row;
  const problem = { ...generateProblem(), block };
  return saveSession({ ...row, current_problem: problem });
}

export async function resolveMathEnduranceTestId(testId: number): Promise<number | null> {
  const rows = await sql`
    SELECT id FROM master_tests
    WHERE id = ${testId} AND LOWER(code) = ${MATH_ENDURANCE_TEST_CODE}
    LIMIT 1
  `;
  return rows[0] ? Number(rows[0].id) : null;
}

export async function loadOrCreateMathEnduranceSession(
  participantId: number,
  testId: number
): Promise<MathEnduranceSessionView> {
  let row = await loadSession(participantId, testId);
  if (!row) {
    const problem = generateProblem();
    const inserted = await sql`
      INSERT INTO math_endurance_sessions (
        participant_id, test_id, status, practice_index, practice_problems, current_problem
      ) VALUES (
        ${participantId}, ${testId}, 'practice', 0, ${JSON.stringify([problem])}::jsonb, ${JSON.stringify(problem)}::jsonb
      )
      ON CONFLICT (participant_id, test_id) DO NOTHING
      RETURNING *
    `;
    row = inserted[0] ? normalizeRow(inserted[0]) : await loadSession(participantId, testId);
  }
  if (!row) throw new Error('Sesi Math Endurance tidak dapat dibuat.');
  const now = Date.now();
  row = await finalizeIfNeeded(row, now);
  row = await ensureCurrentProblem(row, now);
  return viewFromRow(row, now);
}

export async function answerMathEndurancePractice(
  participantId: number,
  testId: number,
  rawAnswer: unknown
): Promise<MathEnduranceSessionView> {
  const digit = parseAnswerDigit(rawAnswer);
  let row = await loadSession(participantId, testId);
  if (!row) throw new Error('Sesi Math Endurance tidak ditemukan.');
  if (row.status !== 'practice') return viewFromRow(row);
  if (digit == null) return viewFromRow(row);
  if (!row.current_problem) row = await ensureCurrentProblem(row);
  const problem = row.current_problem!;
  const expected = lastDigitOfSum(problem.a, problem.b);
  const correct = digit === expected;
  const practiceAnswers = [...row.practice_answers, { answer: digit, correct }];
  const nextIndex = row.practice_index + 1;
  if (nextIndex >= MATH_ENDURANCE_PRACTICE_COUNT) {
    const saved = await saveSession({
      ...row,
      status: 'ready',
      practice_index: nextIndex,
      practice_answers: practiceAnswers,
      current_problem: null,
    });
    return viewFromRow(saved, Date.now(), { correct, expected });
  }
  const nextProblem = generateProblem();
  const saved = await saveSession({
    ...row,
    practice_index: nextIndex,
    practice_answers: practiceAnswers,
    practice_problems: [...row.practice_problems, nextProblem],
    current_problem: nextProblem,
  });
  return viewFromRow(saved, Date.now(), { correct, expected });
}

export async function startMathEnduranceScored(
  participantId: number,
  testId: number
): Promise<MathEnduranceSessionView> {
  let row = await loadSession(participantId, testId);
  if (!row) throw new Error('Sesi Math Endurance tidak ditemukan.');
  const now = Date.now();
  row = await finalizeIfNeeded(row, now);
  if (row.status === 'completed' || row.status === 'scored') {
    row = await ensureCurrentProblem(row, now);
    return viewFromRow(row, now);
  }
  if (row.status !== 'ready') {
    throw new Error('Selesaikan latihan terlebih dahulu.');
  }
  const started = new Date(now);
  const ends = new Date(now + MATH_ENDURANCE_TOTAL_DURATION_SEC * 1000);
  const problem = { ...generateProblem(), block: 1 };
  const saved = await saveSession({
    ...row,
    status: 'scored',
    scored_started_at: started.toISOString(),
    scored_ends_at: ends.toISOString(),
    current_problem: problem,
    answers: [],
  });
  return viewFromRow(saved, now);
}

export async function answerMathEnduranceScored(
  participantId: number,
  testId: number,
  rawAnswer: unknown
): Promise<MathEnduranceSessionView> {
  const digit = parseAnswerDigit(rawAnswer);
  let row = await loadSession(participantId, testId);
  if (!row) throw new Error('Sesi Math Endurance tidak ditemukan.');
  const now = Date.now();
  row = await finalizeIfNeeded(row, now);
  if (row.status !== 'scored') return viewFromRow(row, now);
  if (digit == null) {
    row = await ensureCurrentProblem(row, now);
    return viewFromRow(row, now);
  }
  if (!row.scored_started_at) return viewFromRow(row, now);
  const block = scoredBlockAt(row.scored_started_at, now);
  if (block > 10) {
    row = await finalizeIfNeeded(row, now);
    return viewFromRow(row, now);
  }
  row = await ensureCurrentProblem(row, now);
  const problem = row.current_problem;
  if (!problem) return viewFromRow(row, now);
  const recorded: MathEnduranceRecordedAnswer = {
    block,
    a: problem.a,
    b: problem.b,
    answer: digit,
    answered_at: new Date(now).toISOString(),
  };
  const nextProblem = { ...generateProblem(), block };
  const saved = await saveSession({
    ...row,
    answers: [...row.answers, recorded],
    current_problem: nextProblem,
  });
  return viewFromRow(saved, now);
}

export async function syncMathEnduranceSession(
  participantId: number,
  testId: number
): Promise<MathEnduranceSessionView> {
  return loadOrCreateMathEnduranceSession(participantId, testId);
}

export async function finalizeMathEnduranceSession(
  participantId: number,
  testId: number
): Promise<{ view: MathEnduranceSessionView; scoring: MathEnduranceScore | null }> {
  let row = await loadSession(participantId, testId);
  if (!row) throw new Error('Sesi Math Endurance tidak ditemukan.');
  const now = Date.now();
  row = await finalizeIfNeeded(row, now);
  if (row.status !== 'completed') {
    return { view: viewFromRow(row, now), scoring: null };
  }
  const scoring = calculateMathEnduranceScore({ answers: row.answers });
  await persistResult(participantId, testId, row.answers);
  return { view: viewFromRow(row, now), scoring };
}

export async function loadCompletedMathEnduranceAnswers(
  participantId: number,
  testId: number
): Promise<MathEnduranceRecordedAnswer[] | null> {
  const row = await loadSession(participantId, testId);
  if (!row) return null;
  const now = Date.now();
  const finalized = await finalizeIfNeeded(row, now);
  if (finalized.status !== 'completed') return null;
  return finalized.answers;
}
