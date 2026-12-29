'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  MATH_ENDURANCE_BLOCK_COUNT,
  MATH_ENDURANCE_PRACTICE_COUNT,
  MATH_ENDURANCE_RULE_TEXT,
  MATH_ENDURANCE_TEST_INSTRUCTIONS,
} from '@/lib/scoring/mathEndurance';
import { scoredPhaseAt, type MathEndurancePhase } from '@/lib/mathEnduranceTiming';

interface IssuedProblem {
  a: number;
  b: number;
}

interface PendingAnswer {
  seq: number;
  a: number;
  b: number;
  answer: number;
  entered_at: string;
  block: number;
}

interface SessionView {
  status: 'practice' | 'ready' | 'scored' | 'completed';
  practice_index: number;
  practice_count: number;
  problem: IssuedProblem | null;
  current_block: number | null;
  remaining_ms: number;
  block_remaining_ms: number;
  server_now: string;
  scored_started_at?: string | null;
  scored_ends_at: string | null;
  completed: boolean;
  practice_feedback: { correct: boolean; expected: number } | null;
  issued_problems?: IssuedProblem[];
  accepted_seqs?: number[];
  last_accepted_seq?: number;
}

interface MathEnduranceStageProps {
  testId: number;
  testName: string;
  participantId: number;
  assessmentToken: string | null;
  brandColor: string;
  onComplete: () => void;
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

function storageKey(participantId: number, testId: number): string {
  return `math-endurance:${participantId}:${testId}`;
}

function readPending(participantId: number, testId: number): PendingAnswer[] {
  try {
    const raw = localStorage.getItem(storageKey(participantId, testId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePending(participantId: number, testId: number, pending: PendingAnswer[]) {
  try {
    localStorage.setItem(storageKey(participantId, testId), JSON.stringify(pending));
  } catch {
    // Private mode can reject storage. The in-memory queue still retries while the page stays open.
  }
}

export function MathEnduranceStage({
  testId,
  testName,
  participantId,
  assessmentToken,
  brandColor,
  onComplete,
}: MathEnduranceStageProps) {
  const [session, setSession] = useState<SessionView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [digit, setDigit] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasAgreed, setHasAgreed] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(0);
  const [clockOffset, setClockOffset] = useState(0);
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [localProblem, setLocalProblem] = useState<IssuedProblem | null>(null);
  const [phonePad, setPhonePad] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const completeOnce = useRef(false);
  const breakLockRef = useRef(false);
  const heldFromBreakRef = useRef(new Set<string>());
  const pointerFromBreakRef = useRef(false);
  const phaseRef = useRef<MathEndurancePhase | null>(null);
  const issuedRef = useRef<IssuedProblem[]>([]);
  const nextSeqRef = useRef(1);
  const pendingRef = useRef<PendingAnswer[]>([]);
  const flushingRef = useRef(false);
  const finishingRef = useRef(false);
  const statusRef = useRef<SessionView['status'] | null>(null);

  const post = useCallback(
    async (action: string, extra?: Record<string, unknown>) => {
      const res = await fetch('/api/test/math-endurance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          participant_id: participantId,
          test_id: testId,
          assessment_token: assessmentToken || undefined,
          ...extra,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const err = new Error(data.error || 'Gagal memuat tes.') as Error & { status?: number; session?: SessionView };
        err.status = res.status;
        err.session = data.session;
        throw err;
      }
      return data.session as SessionView;
    },
    [assessmentToken, participantId, testId]
  );

  const serverNow = useCallback(() => Date.now() + clockOffset, [clockOffset]);

  const applySession = useCallback(
    (next: SessionView) => {
      setSession(next);
      statusRef.current = next.status;
      const aligned = new Date(next.server_now).getTime();
      setClockOffset(aligned - Date.now());
      setEndsAtMs(next.scored_ends_at ? new Date(next.scored_ends_at).getTime() : null);
      setStartedAtMs(next.scored_started_at ? new Date(next.scored_started_at).getTime() : null);
      setNowTick(Date.now());
      if (next.status !== 'practice' && next.status !== 'ready') setShowInstructions(false);
      if (next.status === 'ready' || next.status === 'scored' || next.status === 'completed') {
        setHasAgreed(true);
      }
      if (next.practice_feedback) {
        setFeedback(
          next.practice_feedback.correct
            ? 'Benar.'
            : `Salah. Jawaban yang benar: ${next.practice_feedback.expected}.`
        );
      }
      if (next.status === 'scored' && next.issued_problems?.length) {
        issuedRef.current = next.issued_problems;
        const accepted = new Set(next.accepted_seqs || []);
        const pending = pendingRef.current.filter((item) => !accepted.has(item.seq));
        pendingRef.current = pending;
        writePending(participantId, testId, pending);
        const maxSeq = Math.max(next.last_accepted_seq || 0, ...pending.map((item) => item.seq), 0);
        nextSeqRef.current = maxSeq + 1;
        setLocalProblem(next.issued_problems[maxSeq] || null);
      } else if (next.status === 'practice') {
        setLocalProblem(next.problem);
      }
    },
    [participantId, testId]
  );

  const flushPending = useCallback(async () => {
    if (flushingRef.current) return;
    if (pendingRef.current.length === 0) return;
    flushingRef.current = true;
    try {
      const batch = [...pendingRef.current].sort((a, b) => a.seq - b.seq);
      const next = await post('scored_answers', { answers: batch });
      const accepted = new Set(next.accepted_seqs || []);
      pendingRef.current = pendingRef.current.filter((item) => !accepted.has(item.seq));
      writePending(participantId, testId, pendingRef.current);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Jawaban belum tersimpan. Mencoba lagi.');
    } finally {
      flushingRef.current = false;
    }
  }, [participantId, post, testId]);

  const sync = useCallback(async () => {
    try {
      pendingRef.current = readPending(participantId, testId);
      const next = await post('sync');
      applySession(next);
      setError(null);
      void flushPending();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat tes.');
    }
  }, [applySession, flushPending, participantId, post, testId]);

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse), (max-width: 767px)');
    const update = () => setPhonePad(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void sync();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [sync]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void sync();
    };
    const onOnline = () => {
      void flushPending();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('pageshow', onVisible);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('pageshow', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [flushPending, sync]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void flushPending();
    }, 800);
    return () => window.clearInterval(timer);
  }, [flushPending]);

  const remainingMs = useMemo(() => {
    if (!endsAtMs) return session?.remaining_ms || 0;
    return Math.max(0, endsAtMs - (nowTick + clockOffset));
  }, [clockOffset, endsAtMs, nowTick, session]);

  const phase = useMemo(() => {
    if (!startedAtMs || session?.status !== 'scored') return null;
    return scoredPhaseAt(startedAtMs, nowTick + clockOffset, endsAtMs);
  }, [clockOffset, endsAtMs, nowTick, session?.status, startedAtMs]);

  const onBreak = phase?.kind === 'break';
  const blockRemainingMs = phase?.kind === 'block' ? phase.remainingMs : 0;
  const breakRemainingMs = phase?.kind === 'break' ? phase.remainingMs : 0;
  const currentBlock = phase?.kind === 'block' ? phase.block : phase?.kind === 'break' ? phase.afterBlock : session?.current_block || 1;

  useEffect(() => {
    phaseRef.current = phase;
    const locked = phase?.kind === 'break';
    breakLockRef.current = locked;
    if (!locked) return;
    const timer = window.setTimeout(() => setDigit(''), 0);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (session?.status !== 'scored') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (breakLockRef.current) {
        heldFromBreakRef.current.add(event.key);
        event.preventDefault();
        return;
      }
      if (heldFromBreakRef.current.has(event.key)) {
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      heldFromBreakRef.current.delete(event.key);
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [session?.status]);

  const finishScored = useCallback(async () => {
    if (finishingRef.current || completeOnce.current) return;
    finishingRef.current = true;
    try {
      for (let attempt = 0; attempt < 30; attempt += 1) {
        await flushPending();
        if (pendingRef.current.length === 0) break;
        await new Promise((resolve) => window.setTimeout(resolve, 500));
      }
      if (pendingRef.current.length > 0) {
        setError('Masih ada jawaban yang belum tersimpan. Tes belum ditutup.');
        finishingRef.current = false;
        return;
      }
      const lastSeq = Math.max(0, nextSeqRef.current - 1);
      const next = await post('finalize', { last_seq: lastSeq });
      applySession(next);
      try {
        localStorage.removeItem(storageKey(participantId, testId));
      } catch {
        // ignore
      }
    } catch (err: unknown) {
      const sessionFromError = err && typeof err === 'object' && 'session' in err ? (err as { session?: SessionView }).session : null;
      if (sessionFromError) applySession(sessionFromError);
      setError(err instanceof Error ? err.message : 'Gagal menutup tes.');
      finishingRef.current = false;
    }
  }, [applySession, flushPending, participantId, post, testId]);

  useEffect(() => {
    if (session?.status !== 'scored') return;
    if (remainingMs > 0) return;
    const timer = window.setTimeout(() => {
      void finishScored();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [finishScored, remainingMs, session?.status]);

  useEffect(() => {
    if (session?.status === 'completed' && !completeOnce.current) {
      completeOnce.current = true;
      onComplete();
    }
  }, [onComplete, session?.status]);

  useEffect(() => {
    if (phonePad) return;
    if (session?.status === 'practice' || (session?.status === 'scored' && phase?.kind === 'block')) {
      inputRef.current?.focus();
    }
  }, [localProblem?.a, localProblem?.b, phase?.kind, phonePad, session?.status]);

  const submitDigit = (value: string) => {
    if (!session) return;
    if (session.status === 'scored' && (breakLockRef.current || pointerFromBreakRef.current)) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    const last = trimmed.slice(-1);
    if (!/^[0-9]$/.test(last)) return;
    setDigit('');

    if (session.status === 'practice') {
      if (busy) return;
      setBusy(true);
      void post('practice_answer', { answer: last })
        .then((next) => applySession(next))
        .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Gagal menyimpan jawaban.'))
        .finally(() => setBusy(false));
      return;
    }

    if (session.status !== 'scored' || !startedAtMs || !endsAtMs) return;
    const enteredMs = serverNow();
    if (enteredMs >= endsAtMs) return;
    const livePhase = scoredPhaseAt(startedAtMs, enteredMs, endsAtMs);
    if (livePhase.kind !== 'block') return;
    const problem = localProblem;
    if (!problem) return;
    const seq = nextSeqRef.current;
    const block = livePhase.block;
    const pending: PendingAnswer = {
      seq,
      a: problem.a,
      b: problem.b,
      answer: Number(last),
      entered_at: new Date(enteredMs).toISOString(),
      block,
    };
    nextSeqRef.current = seq + 1;
    pendingRef.current = [...pendingRef.current, pending];
    writePending(participantId, testId, pendingRef.current);
    setLocalProblem(issuedRef.current[seq] || null);
    setFeedback(null);
    void flushPending();
  };

  const startPractice = () => {
    if (!hasAgreed) return;
    setShowInstructions(false);
  };

  const startScored = async () => {
    setBusy(true);
    try {
      const next = await post('start_scored');
      applySession(next);
      setFeedback(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memulai tes.');
    } finally {
      setBusy(false);
    }
  };

  if (error && !session) {
    return (
      <div className="max-w-lg w-full bg-white rounded-3xl border border-red-200 p-6 text-center shadow-xl">
        <p className="text-sm text-red-700 font-semibold">{error}</p>
        <button
          type="button"
          onClick={() => void sync()}
          className="mt-4 px-4 py-2 rounded-xl text-white font-bold"
          style={{ backgroundColor: brandColor }}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (!session) {
    return <p className="text-sm font-semibold text-slate-500">Memuat tes...</p>;
  }

  if (showInstructions && (session.status === 'practice' || session.status === 'ready')) {
    return (
      <div className="flex flex-col max-w-xl w-full">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="p-6 text-white" style={{ backgroundColor: brandColor }}>
            <h2 className="text-xl font-bold mb-1">Instruksi: {testName}</h2>
            <p className="text-white/80 text-xs">Mohon baca dengan teliti sebelum memulai.</p>
          </div>
          <div className="p-6 text-sm text-slate-600 leading-relaxed space-y-4">
            <p>{MATH_ENDURANCE_TEST_INSTRUCTIONS}</p>
            <p className="text-xs text-slate-500 italic border-l-2 border-indigo-200 pl-3 py-1">
              {MATH_ENDURANCE_RULE_TEXT}
            </p>
            <p>
              Setelah instruksi, Anda mengerjakan {MATH_ENDURANCE_PRACTICE_COUNT} soal latihan yang tidak dinilai.
              Tes sesungguhnya terdiri dari {MATH_ENDURANCE_BLOCK_COUNT} blok, masing-masing 30 detik. Setiap blok berjalan terus-menerus. Setelah blok 1 sampai 9 ada jeda 5 detik. Sesi dinilai berlangsung 5 menit 45 detik.
            </p>
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs space-y-2.5">
              <div className="font-extrabold text-amber-900 flex items-center gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>PERHATIAN — PERATURAN PENGERJAAN TES:</span>
              </div>
              <p className="text-amber-800 leading-relaxed font-semibold">
                Sesi tes psikotes online ini hanya dapat dikerjakan 1 (satu) kali dan tidak dapat diulang.
                Pastikan koneksi internet Anda stabil dan Anda berada di lingkungan yang tenang sebelum menekan tombol mulai.
              </p>
              <label className="flex items-start gap-2.5 pt-2 border-t border-amber-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasAgreed}
                  onChange={(e) => setHasAgreed(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-amber-300 focus:ring-indigo-500 mt-0.5"
                />
                <span className="text-[11px] font-extrabold text-amber-950 leading-tight">
                  Saya telah membaca, memahami, dan mengerti bahwa tes ini hanya dapat dikerjakan 1 (satu) kali dan tidak dapat diulang.
                </span>
              </label>
            </div>
          </div>
          <div className="p-4 bg-slate-50 border-t border-slate-100">
            <button
              type="button"
              onClick={startPractice}
              disabled={!hasAgreed}
              className={`w-full text-white font-bold py-4 rounded-xl shadow-lg ${
                hasAgreed ? 'hover:opacity-90' : 'opacity-40 cursor-not-allowed'
              }`}
              style={{ backgroundColor: brandColor }}
            >
              {hasAgreed ? 'Lanjut ke Latihan' : 'Centang Ceklis Konfirmasi Di Atas Untuk Memulai'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (session.status === 'ready') {
    return (
      <div className="flex flex-col max-w-xl w-full">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 space-y-4 text-center">
          <h2 className="text-xl font-bold text-slate-900">Latihan selesai</h2>
          {feedback ? <p className="text-sm font-semibold text-slate-700">{feedback}</p> : null}
          <p className="text-sm text-slate-600 leading-relaxed">
            Tes sesungguhnya terdiri dari {MATH_ENDURANCE_BLOCK_COUNT} blok × 30 detik. Setiap blok berjalan terus-menerus. Setelah blok 1 sampai 9 ada jeda 5 detik. Sesi dinilai berlangsung 5 menit 45 detik.
            Tidak ada umpan balik benar atau salah selama tes dinilai.
          </p>
          <button
            type="button"
            onClick={() => void startScored()}
            disabled={busy}
            className="w-full text-white font-bold py-4 rounded-xl shadow-lg disabled:opacity-50"
            style={{ backgroundColor: brandColor }}
          >
            Mulai Tes Sesungguhnya
          </button>
        </div>
      </div>
    );
  }

  const shown = session.status === 'scored' ? localProblem : session.problem;
  const pad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

  return (
    <div className="flex flex-col max-w-xl w-full">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500">
          {session.status === 'practice' ? (
            <span>
              Latihan {Math.min(session.practice_index + 1, MATH_ENDURANCE_PRACTICE_COUNT)}/{MATH_ENDURANCE_PRACTICE_COUNT}
            </span>
          ) : (
            <span>
              Blok {currentBlock}/{MATH_ENDURANCE_BLOCK_COUNT}
            </span>
          )}
          {session.status === 'scored' ? (
            <span className="font-mono text-red-600">
              {onBreak ? `jeda ${formatClock(breakRemainingMs)}` : formatClock(blockRemainingMs)} · sisa {formatClock(remainingMs)}
            </span>
          ) : (
            <span>Tidak dinilai</span>
          )}
        </div>
        <div className="p-6 text-center space-y-4">
          {onBreak && phase?.kind === 'break' ? (
            <div className="space-y-3 py-8">
              <p className="text-lg font-bold text-slate-900">
                Blok {phase.afterBlock} selesai. Bersiap untuk Blok {phase.nextBlock}
              </p>
              <p className="text-sm text-slate-600">
                Siapkan jari Anda. Blok berikutnya dimulai dalam {Math.max(1, Math.ceil(breakRemainingMs / 1000))} detik.
              </p>
              <p className="font-mono text-5xl font-black text-slate-900">{Math.max(1, Math.ceil(breakRemainingMs / 1000))}</p>
            </div>
          ) : (
            <>
          <p className="text-xs text-slate-500">{MATH_ENDURANCE_RULE_TEXT}</p>
          <div className="text-6xl sm:text-7xl font-black tracking-widest text-slate-900 py-6">
            {shown ? `${shown.a} + ${shown.b}` : '—'}
          </div>
            </>
          )}
          {session.status === 'practice' && feedback ? (
            <p className={`text-sm font-bold ${feedback.startsWith('Benar') ? 'text-emerald-600' : 'text-red-600'}`}>
              {feedback}
            </p>
          ) : null}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitDigit(inputRef.current?.value || digit);
            }}
            className="flex justify-center"
          >
            <input
              ref={inputRef}
              value={digit}
              readOnly={phonePad}
              inputMode={phonePad ? 'none' : 'numeric'}
              autoComplete="off"
              aria-label="Jawaban angka belakang"
              onChange={(event) => {
                if (phonePad || breakLockRef.current) return;
                const next = event.target.value.replace(/\D/g, '').slice(-1);
                setDigit(next);
              }}
              onKeyDown={(event) => {
                if (phonePad || breakLockRef.current || heldFromBreakRef.current.has(event.key)) {
                  event.preventDefault();
                  return;
                }
                if (event.key === 'Enter') {
                  event.preventDefault();
                  submitDigit(event.currentTarget.value || digit);
                }
              }}
              className="w-28 text-center text-4xl font-bold border-2 border-slate-200 focus:border-slate-400 rounded-xl py-3 outline-none"
            />
          </form>
          <p className="hidden text-xs text-slate-400 md:block">Tekan Enter untuk menjawab. Jawaban kosong tidak dihitung.</p>
          <p className="text-xs text-slate-400 md:hidden">Ketuk angka pada papan tombol untuk menjawab. Jawaban kosong tidak dihitung.</p>
          <div className={`grid grid-cols-3 gap-2 ${phonePad ? '' : 'md:hidden'}`}>
            {pad.map((key) => (
              <button
                key={key}
                type="button"
                onPointerDown={() => {
                  if (breakLockRef.current) pointerFromBreakRef.current = true;
                }}
                onClick={() => {
                  if (pointerFromBreakRef.current) {
                    pointerFromBreakRef.current = false;
                    return;
                  }
                  if (breakLockRef.current) return;
                  submitDigit(key);
                }}
                className="py-4 rounded-xl bg-slate-100 text-2xl font-bold text-slate-800 active:scale-95"
              >
                {key}
              </button>
            ))}
          </div>
          {error ? <p className="text-xs text-red-600 font-semibold">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
