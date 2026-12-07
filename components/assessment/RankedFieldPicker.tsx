'use client';

import { fieldStatusLabel } from '@/lib/scoring/ssw';

export interface RankedPickerField {
  code: string;
  name: string;
  duties?: string | null;
  note?: string | null;
  status?: string | null;
  status_label?: string | null;
}

const RANK_LABELS = ['Pilihan 1 (paling diminati)', 'Pilihan 2', 'Pilihan 3'] as const;

function labelFor(field: RankedPickerField): string | null {
  if (typeof field.status_label === 'string' && field.status_label.trim()) return field.status_label.trim();
  return fieldStatusLabel(field.status);
}

export function RankedFieldPicker({
  fields,
  value,
  onChange,
  helper,
}: {
  fields: RankedPickerField[];
  value: unknown;
  onChange: (next: string[]) => void;
  helper?: string | null;
}) {
  const selected = [0, 1, 2].map((index) => (Array.isArray(value) && typeof value[index] === 'string' ? value[index] : ''));

  const setSlot = (index: number, code: string) => {
    const next = [...selected];
    next[index] = code;
    if (code) {
      for (let other = 0; other < next.length; other += 1) {
        if (other !== index && next[other] === code) next[other] = '';
      }
    }
    onChange(next);
  };

  const taken = new Set(selected.filter(Boolean));
  const complete = selected.every(Boolean) && new Set(selected).size === 3;

  return (
    <div className="space-y-4 w-full">
      {helper ? <p className="text-sm leading-relaxed text-slate-600">{helper}</p> : null}
      {RANK_LABELS.map((label, index) => {
        const current = selected[index];
        const currentField = fields.find((field) => field.code === current);
        return (
          <label key={label} className="block space-y-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500">{label}</span>
            <select
              value={current}
              onChange={(event) => setSlot(index, event.target.value)}
              className="w-full rounded-2xl border-2 border-slate-300 bg-white px-4 py-3.5 text-sm font-bold text-slate-900 focus:border-slate-500 focus:outline-none"
            >
              <option value="">Pilih bidang</option>
              {fields.map((field) => {
                const blocked = taken.has(field.code) && field.code !== current;
                if (blocked) return null;
                const badge = labelFor(field);
                return (
                  <option key={field.code} value={field.code}>
                    {badge ? `${field.name} (${badge})` : field.name}
                  </option>
                );
              })}
            </select>
            {currentField ? (
              <span className="block space-y-1 px-1">
                {labelFor(currentField) ? (
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      currentField.status === 'closed'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {labelFor(currentField)}
                  </span>
                ) : null}
                {currentField.duties ? (
                  <span className="block text-xs leading-relaxed text-slate-500">{currentField.duties}</span>
                ) : null}
                {currentField.note ? (
                  <span className="block text-xs leading-relaxed text-slate-500">{currentField.note}</span>
                ) : null}
              </span>
            ) : null}
          </label>
        );
      })}
      {!complete ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-xs font-bold text-rose-700 md:text-sm">
          Pilih 3 bidang yang berbeda sebelum melanjutkan.
        </p>
      ) : null}
    </div>
  );
}
