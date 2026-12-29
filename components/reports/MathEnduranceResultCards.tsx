import { mathEnduranceReportModel } from '@/lib/scoring/mathEndurance';

export function MathEnduranceResultCards({
  results,
}: {
  results: { id?: unknown; test_code?: string | null; scoring_data?: object | null }[];
}) {
  const cards = (results || [])
    .map((result) => ({
      result,
      model: mathEnduranceReportModel(result?.test_code, result?.scoring_data),
    }))
    .filter((entry) => entry.model);

  if (cards.length === 0) return null;

  return (
    <div className="space-y-4">
      {cards.map(({ result, model }) =>
        model ? (
          <section key={String(result.id ?? model.title)} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Math Endurance</div>
            <h4 className="mt-1 font-display text-base font-bold text-slate-900">{model.title}</h4>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">{model.whatItMeasures}</p>

            <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {model.indicators.map((indicator) => (
                <div key={indicator.label} className="rounded-xl border border-slate-100 px-3 py-2">
                  <dt className="text-xs text-slate-500">{indicator.label}</dt>
                  <dd className="text-sm font-bold text-slate-900">{indicator.value}</dd>
                  <dd className="text-xs font-semibold text-blue-800">{indicator.category}</dd>
                </div>
              ))}
            </dl>

            <h5 className="mt-5 text-xs font-extrabold uppercase tracking-wide text-slate-500">{model.chartTitle}</h5>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-bold">Blok</th>
                    {model.blocks.map((block) => (
                      <th key={block.block} className="py-2 pr-2 font-bold">
                        B{block.block}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="py-2 pr-3 font-bold text-blue-700">Benar</td>
                    {model.blocks.map((block) => (
                      <td key={`c-${block.block}`} className="py-2 pr-2 font-bold text-slate-900">
                        {block.correct}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-bold text-red-600">Salah</td>
                    {model.blocks.map((block) => (
                      <td key={`w-${block.block}`} className="py-2 pr-2 text-slate-700">
                        {block.wrong}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className="mt-2 space-y-1">
              {model.chartNotes.map((note) => (
                <li key={note} className="text-[11px] leading-relaxed text-slate-500">
                  {note}
                </li>
              ))}
            </ul>

            <p className="mt-4 text-sm leading-relaxed text-slate-700">{model.interpretation}</p>

            {model.candidateTypes.map((type) => (
              <div key={type.name} className="mt-3 rounded-xl bg-blue-50 px-3 py-2">
                <p className="text-sm font-bold text-blue-950">{type.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-blue-900">
                  Interpretasi Perilaku Kerja: {type.interpretation}
                </p>
              </div>
            ))}
          </section>
        ) : null
      )}
    </div>
  );
}
