import { Badge } from '@/components/ui/Badge';
import { sswReportModel, type SswFieldView } from '@/lib/scoring/ssw';

function StatusBadge({ label, status }: { label: string | null; status?: string | null }) {
  if (!label) return null;
  const variant = status === 'closed' ? 'danger' : status === 'upcoming' ? 'warning' : 'default';
  return (
    <Badge variant={variant} className="!normal-case !tracking-normal">
      {label}
    </Badge>
  );
}

function FieldList({ fields }: { fields: SswFieldView[] }) {
  return (
    <ul className="mt-2 space-y-2">
      {fields.map((field) => (
        <li key={field.code} className="text-xs leading-relaxed text-slate-700">
          <span className="font-bold text-slate-900">{field.name}</span>{' '}
          <StatusBadge label={field.status_label} status={field.status} />
          {field.note ? <span className="mt-0.5 block text-slate-500">{field.note}</span> : null}
          {field.duties ? <span className="mt-0.5 block text-slate-500">{field.duties}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function SswResultCards({
  results,
}: {
  results: { id?: unknown; test_code?: string | null; scoring_data?: object | null }[];
}) {
  const cards = (results || [])
    .map((result) => ({
      result,
      model: sswReportModel(result?.test_code, result?.scoring_data),
    }))
    .filter((entry) => entry.model);

  if (cards.length === 0) return null;

  return (
    <div className="space-y-4">
      {cards.map(({ result, model }) =>
        model ? (
          <section key={String(result.id ?? model.title)} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">SSW</div>
            <h4 className="mt-1 font-display text-base font-bold text-slate-900">{model.title}</h4>
            <p className="mt-1 text-sm font-bold text-slate-800">{model.headline}</p>
            <p className="mt-3 rounded-xl bg-teal-50 px-3 py-2 text-xs leading-relaxed text-teal-950">{model.clusterLevelNote}</p>

            <h5 className="mt-4 text-xs font-extrabold uppercase tracking-wide text-slate-500">Skor dimensi minat</h5>
            <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {model.dimensions.map((dimension) => (
                <div key={dimension.key} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2">
                  <dt className="text-xs text-slate-600">{dimension.label}</dt>
                  <dd className="text-sm font-bold text-slate-900">{dimension.display}</dd>
                </div>
              ))}
            </dl>

            <h5 className="mt-5 text-xs font-extrabold uppercase tracking-wide text-slate-500">3 kluster dengan kecocokan tertinggi</h5>
            <div className="mt-2 space-y-3">
              {model.top3.map((cluster) => (
                <article key={cluster.code} className="rounded-2xl border border-slate-200 p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h6 className="text-sm font-bold text-slate-900">
                      Peringkat {cluster.rank}. {cluster.label}
                    </h6>
                    <p className="text-sm font-bold text-teal-800">Kecocokan kluster {cluster.match_display}</p>
                  </div>
                  <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">Bidang SSW pada kluster ini</p>
                  <FieldList fields={cluster.fields} />
                  <p className="mt-2 text-xs text-slate-700">
                    <span className="font-bold">Hal yang perlu diperhatikan: </span>
                    {cluster.constraint}
                  </p>
                  {cluster.note ? <p className="mt-1 text-xs leading-relaxed text-slate-500">{cluster.note}</p> : null}
                </article>
              ))}
            </div>

            <h5 className="mt-5 text-xs font-extrabold uppercase tracking-wide text-slate-500">Urutan seluruh kluster</h5>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Jika persentase sama, kluster yang lebih awal (A ke F) berada di peringkat lebih tinggi.
            </p>
            <ol className="mt-2 space-y-1">
              {model.ranking.map((cluster) => (
                <li key={cluster.code} className="flex items-center justify-between text-xs text-slate-700">
                  <span>
                    {cluster.rank}. {cluster.label}
                  </span>
                  <span className="font-bold text-slate-900">{cluster.match_display}</span>
                </li>
              ))}
            </ol>

            <h5 className="mt-5 text-xs font-extrabold uppercase tracking-wide text-slate-500">
              Pilihan peserta dibanding 3 kluster teratas
            </h5>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Kecocokan kluster (%) mengikuti kluster tempat bidang itu berada, bukan penilaian pada bidang itu sendiri.
            </p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-bold">Pilihan</th>
                    <th className="py-2 pr-3 font-bold">Bidang</th>
                    <th className="py-2 pr-3 font-bold">Kluster</th>
                    <th className="py-2 pr-3 font-bold">Kecocokan kluster (%)</th>
                    <th className="py-2 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {model.choices.map((choice) => (
                    <tr key={choice.order} className="border-b border-slate-100 align-top">
                      <td className="py-2 pr-3 font-bold text-slate-900">{choice.order}</td>
                      <td className="py-2 pr-3 text-slate-800">
                        <span className="font-bold">{choice.field_name}</span>{' '}
                        <StatusBadge label={choice.status_label} status={choice.status} />
                        {choice.note ? <span className="mt-0.5 block text-slate-500">{choice.note}</span> : null}
                      </td>
                      <td className="py-2 pr-3 text-slate-700">{choice.cluster_label}</td>
                      <td className="py-2 pr-3 font-bold text-slate-900">{choice.cluster_match_display}</td>
                      <td className="py-2">
                        <Badge
                          variant={choice.choice_status === 'Masuk 3 teratas' ? 'success' : 'warning'}
                          className="!normal-case !tracking-normal"
                        >
                          {choice.choice_status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{model.constraintNote}</p>
          </section>
        ) : null
      )}
    </div>
  );
}
