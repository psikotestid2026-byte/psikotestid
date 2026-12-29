'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  MATH_ENDURANCE_BLOCK_COUNT,
  MATH_ENDURANCE_PRACTICE_COUNT,
  MATH_ENDURANCE_RULE_TEXT,
  MATH_ENDURANCE_TEST_INSTRUCTIONS,
} from '@/lib/scoring/mathEndurance';

interface SessionView {
  status: 'practice' | 'ready' | 'scored' | 'completed';
  practice_index: number;
  practice_count: number;
  problem: { a: number; b: number } | null;
  current_block: number | null;
  remaining_ms: number;
  block_remaining_ms: number;
  server_now: string;
  scored_ends_at: string | null;
  completed: boolean;
  practice_feedback: { correct: boolean; expected: number } | null;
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
  const inputRef = useRef<HTMLInputElement>(null);
  const completeOnce = useRef(false);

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
        throw new Error(data.error || 'Gagal memuat tes.');
      }
      return data.session as SessionView;
    },
    [assessmentToken, participantId, testId]
  );

  const applySession = useCallback((next: SessionView) => {
    setSession(next);
    const serverNow = new Date(next.server_now).getTime();
    setClockOffset(serverNow - Date.now());
    setEndsAtMs(next.scored_ends_at ? new Date(next.scored_ends_at).getTime() : null);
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
  }, []);

  const sync = useCallback(async () => {
    try {
      const next = await post('sync');
      applySession(next);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat tes.');
    }
  }, [applySession, post]);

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
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('pageshow', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('pageshow', onVisible);
    };
  }, [sync]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);

  const remainingMs = useMemo(() => {
    if (!endsAtMs) return session?.remaining_ms || 0;
    return Math.max(0, endsAtMs - (nowTick + clockOffset));
  }, [clockOffset, endsAtMs, nowTick, session]);

  const blockRemainingMs = useMemo(() => {
    if (!session?.scored_ends_at || session.status !== 'scored') return 0;
    const ends = new Date(session.scored_ends_at).getTime();
    const started = ends - MATH_ENDURANCE_BLOCK_COUNT * 30_000;
    const elapsed = Math.max(0, nowTick + clockOffset - started);
    if (elapsed >= MATH_ENDURANCE_BLOCK_COUNT * 30_000) return 0;
    return 30_000 - (elapsed % 30_000);
  }, [clockOffset, nowTick, session]);

  useEffect(() => {
    if (session?.status !== 'scored') return;
    if (remainingMs > 0) return;
    void (async () => {
      try {
        const next = await post('finalize');
        applySession(next);
      } catch {
        void sync();
      }
    })();
  }, [applySession, post, remainingMs, session?.status, sync]);

  useEffect(() => {
    if (session?.status !== 'scored') return;
    const poll = window.setInterval(() => {
      void sync();
    }, 4000);
    return () => window.clearInterval(poll);
  }, [session?.status, sync]);

  useEffect(() => {
    if (session?.status === 'completed' && !completeOnce.current) {
      completeOnce.current = true;
      onComplete();
    }
  }, [onComplete, session?.status]);

  useEffect(() => {
    if (session?.status === 'practice' || session?.status === 'scored') {
      inputRef.current?.focus();
    }
  }, [session?.problem?.a, session?.problem?.b, session?.status]);

  const submitDigit = async (value: string) => {
    if (!session || busy) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    const last = trimmed.slice(-1);
    if (!/^[0-9]$/.test(last)) return;
    setBusy(true);
    setDigit('');
    try {
      if (session.status === 'practice') {
        const next = await post('practice_answer', { answer: last });
        applySession(next);
      } else if (session.status === 'scored') {
        setFeedback(null);
        const next = await post('scored_answer', { answer: last });
        applySession(next);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan jawaban.');
    } finally {
      setBusy(false);
    }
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
              Tes sesungguhnya terdiri dari {MATH_ENDURANCE_BLOCK_COUNT} blok, masing-masing 30 detik, dan berjalan terus-menerus.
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
            Tes sesungguhnya terdiri dari {MATH_ENDURANCE_BLOCK_COUNT} blok × 30 detik dan berjalan terus-menerus.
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
              Blok {session.current_block || 1}/{MATH_ENDURANCE_BLOCK_COUNT}
            </span>
          )}
          {session.status === 'scored' ? (
            <span className="font-mono text-red-600">
              {formatClock(blockRemainingMs)} · sisa {formatClock(remainingMs)}
            </span>
          ) : (
            <span>Tidak dinilai</span>
          )}
        </div>
        <div className="p-6 text-center space-y-4">
          <p className="text-xs text-slate-500">{MATH_ENDURANCE_RULE_TEXT}</p>
          <div className="text-6xl sm:text-7xl font-black tracking-widest text-slate-900 py-6">
            {session.problem ? `${session.problem.a} + ${session.problem.b}` : '—'}
          </div>
          {session.status === 'practice' && feedback ? (
            <p className={`text-sm font-bold ${feedback.startsWith('Benar') ? 'text-emerald-600' : 'text-red-600'}`}>
              {feedback}
            </p>
          ) : null}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitDigit(digit);
            }}
            className="flex justify-center"
          >
            <input
              ref={inputRef}
              value={digit}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Jawaban angka belakang"
              onChange={(event) => {
                const next = event.target.value.replace(/\D/g, '').slice(-1);
                setDigit(next);
              }}
              className="w-28 text-center text-4xl font-bold border-2 border-slate-200 focus:border-slate-400 rounded-xl py-3 outline-none"
            />
          </form>
          <p className="hidden text-xs text-slate-400 md:block">Tekan Enter untuk menjawab. Jawaban kosong tidak dihitung.</p>
          <p className="text-xs text-slate-400 md:hidden">Ketuk angka pada papan tombol untuk menjawab. Jawaban kosong tidak dihitung.</p>
          <div className="grid grid-cols-3 gap-2 md:hidden">
            {pad.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setDigit(key);
                  void submitDigit(key);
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
