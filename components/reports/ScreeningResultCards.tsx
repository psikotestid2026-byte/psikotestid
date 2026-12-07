import { screeningWebModel, SCREENING_DISCLAIMER } from '@/lib/scoring/screening';

export function ScreeningResultCards({
  results,
}: {
  results: { id?: unknown; test_code?: string | null; scoring_data?: object | null }[];
}) {
  const cards = (results || [])
    .map((result) => ({
      result,
      model: screeningWebModel(result?.test_code, result?.scoring_data),
    }))
    .filter((entry) => entry.model);

  if (cards.length === 0) return null;

  return (
    <div className="space-y-3">
      {cards.map(({ result, model }) =>
        model ? (
          <div key={String(result.id ?? model.code)} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{model.code.toUpperCase()}</div>
            <h4 className="mt-1 font-display text-sm font-bold text-slate-900">{model.title}</h4>
            <p className="mt-1 text-sm font-bold text-slate-800">{model.headline}</p>
            {model.rows.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {model.rows.map((row) => (
                  <li key={row.label} className="text-xs text-slate-700">
                    <span className="font-bold text-slate-900">{row.label}: </span>
                    {row.value}
                    {row.note ? <span className="mt-0.5 block text-slate-500">{row.note}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {model.areaNote ? <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{model.areaNote}</p> : null}
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{model.disclaimer || SCREENING_DISCLAIMER}</p>
          </div>
        ) : null
      )}
    </div>
  );
}
