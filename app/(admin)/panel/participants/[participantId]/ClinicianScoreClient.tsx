'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { HAMA_FORM_LABEL } from '@/lib/scoring/screening';
import { ScreeningResultCards } from '@/components/reports/ScreeningResultCards';

const fetcher = (url: string) => fetch(url).then(async (res) => {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Gagal memuat data.');
  return body;
});

export default function ClinicianScorePage({ participantId }: { participantId: number }) {
  const { data, error, isLoading, mutate } = useSWR(`/api/admin/participants/${participantId}/hama`, fetcher);
  const [scores, setScores] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  const items = data?.items || [];
  const existing = data?.result?.raw_answers || {};

  const valueAt = (index: number) => {
    if (scores[index] != null) return scores[index];
    const stored = existing[String(index)] ?? existing[index];
    return stored == null || stored === '' ? '' : String(stored);
  };

  const save = async () => {
    const payload = items.map((_: unknown, index: number) => Number(valueAt(index)));
    if (payload.some((value: number) => !Number.isInteger(value) || value < 0 || value > 4)) {
      toast.error('Isi semua skor klinisi dari 0 sampai 4.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/participants/${participantId}/hama`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scores: payload }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body.error || 'Gagal menyimpan skor klinisi.');
        return;
      }
      toast.success('Skor klinisi tersimpan.');
      setScores({});
      await mutate();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan skor klinisi.');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Memuat skor klinisi...
      </div>
    );
  }
  if (error || !data?.success) {
    return <p className="text-sm text-red-600">{error?.message || 'Data peserta tidak tersedia.'}</p>;
  }

  const participant = data.participant;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link href="/panel/participants" className="text-xs font-bold text-indigo-700 hover:underline">
            Kembali ke daftar peserta
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{participant.full_name}</h1>
          <p className="text-sm text-slate-500">
            {participant.company_name} · {participant.campaign_title}
          </p>
        </div>
      </div>

      <ScreeningResultCards
        results={data.result ? [{ id: 'hama', test_code: 'hama', scoring_data: data.result.scoring_data }] : []}
        alerts={data.alerts || []}
      />

      <form
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900">{HAMA_FORM_LABEL}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {data.participant?.hama_assigned
              ? 'HAM-A terpasang pada sesi ini. Kandidat tidak mengisi soal ini.'
              : 'HAM-A belum di-assign ke sesi ini. Skor tetap dapat disimpan untuk peserta ini.'}
          </p>
        </div>
        {items.map((item: { number: number; text: string }, index: number) => (
          <label key={item.number} className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-800">
              {item.number}. {item.text}
            </span>
            <select
              value={valueAt(index)}
              onChange={(event) => setScores((current) => ({ ...current, [index]: event.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Pilih skor</option>
              {(data.options || []).map((option: { value: number; label: string }) => (
                <option key={option.value} value={option.value}>
                  {option.value} — {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan skor klinisi'}
        </button>
      </form>
    </div>
  );
}
