import { screeningWebModel, SCREENING_DISCLAIMER, SRQ_CRITICAL_FLAG } from '@/lib/scoring/screening';

export function ScreeningCriticalBanner() {
  return (
    <div className="rounded-2xl border-2 border-red-700 bg-red-600 px-4 py-3 text-white shadow-sm">
      <div className="text-xs font-extrabold uppercase tracking-wider">Flag kritis</div>
      <p className="mt-1 text-sm font-bold leading-snug">
        Butir 17 SRQ dijawab Ya: terdapat pemikiran untuk mengakhiri hidup.
      </p>
    </div>
  );
}

export function ScreeningResultCards({
  results,
  alerts = [],
}: {
  results: { id?: unknown; test_code?: string | null; scoring_data?: object | null }[];
  alerts?: { flag_code?: string | null }[];
}) {
  const flagged = alerts.some((alert) => String(alert.flag_code || '') === SRQ_CRITICAL_FLAG);
  const cards = (results || [])
    .map((result) => {
      const stored = result?.scoring_data;
      const alreadyCritical =
        stored != null &&
        typeof stored === 'object' &&
        'critical_self_harm' in stored &&
        (stored as { critical_self_harm?: boolean }).critical_self_harm === true;
      return {
        result,
        model: screeningWebModel(result?.test_code, {
          ...(stored || {}),
          critical_self_harm: alreadyCritical || (flagged && String(result?.test_code || '').toLowerCase() === 'srq20'),
        }),
      };
    })
    .filter((entry) => entry.model);

  if (!flagged && cards.length === 0) return null;

  return (
    <div className="space-y-3">
      {flagged ? <ScreeningCriticalBanner /> : null}
      {cards.map(({ result, model }) =>
        model ? (
          <div key={String(result.id ?? model.code)} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{model.code.toUpperCase()}</div>
            <h4 className="mt-1 font-display text-sm font-bold text-slate-900">{model.title}</h4>
            <p className="mt-1 text-sm font-bold text-slate-800">{model.headline}</p>
            {model.critical ? (
              <p className="mt-2 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white">
                Flag kritis butir 17: pemikiran untuk mengakhiri hidup.
              </p>
            ) : null}
            {model.rows.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {model.rows.map((row) => (
                  <li key={row.label} className="text-xs text-slate-700">
                    <span className="font-bold text-slate-900">{row.label}: </span>
                    {row.value}
                  </li>
                ))}
              </ul>
            ) : null}
            {model.yesItems.length > 0 ? (
              <div className="mt-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Butir yang dijawab Ya</div>
                <ul className="mt-1 space-y-1">
                  {model.yesItems.map((item) => (
                    <li key={item.number} className="text-xs text-slate-700">
                      {item.number}. {item.text}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {model.referral ? <p className="mt-3 text-xs font-semibold text-amber-800">{model.referral}</p> : null}
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{model.disclaimer || SCREENING_DISCLAIMER}</p>
          </div>
        ) : null
      )}
    </div>
  );
}
