import { coverFields } from '@/lib/reportTemplateV3';

/** HR result view of the same candidate box printed on the report cover. */
export function CandidateInfoList({ participant }: { participant: Record<string, unknown> | null | undefined }) {
  const fields = coverFields(participant);

  return (
    <section aria-label="Informasi Kandidat" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
      <h3 className="font-display font-bold text-base text-slate-900 mb-4">Informasi Kandidat</h3>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {fields.map((field) => (
          <div key={field.label} className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5 min-w-0">
            <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{field.label}</dt>
            <dd className="text-sm font-semibold text-slate-900 break-words mt-0.5">{field.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
