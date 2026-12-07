import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { sswReportModel, type SswChoiceScore, type SswClusterScore, type SswFieldView } from '@/lib/scoring/ssw';
import { SectionBlock, cardStyles, theme } from '@/components/reports/v3/ReportShell';

const ACCENT = '#0f766e';

function fieldLine(field: SswFieldView): string {
  const badge = field.status_label ? ` [${field.status_label}]` : '';
  const note = field.note ? ` ${field.note}` : '';
  return `${field.name}${badge}${note}`;
}

function ClusterCard({ cluster, accent }: { cluster: SswClusterScore; accent: string }) {
  return (
    <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: accent }]} wrap={false}>
      <Text style={cardStyles.cardTitle}>
        Peringkat {cluster.rank}. {cluster.label}
      </Text>
      <Text style={[cardStyles.body, { fontWeight: 'bold', marginTop: 2 }]}>
        Kecocokan kluster: {cluster.match_display}
      </Text>
      <Text style={[cardStyles.body, { color: theme.muted, marginTop: 2 }]}>Bidang SSW pada kluster ini:</Text>
      {cluster.fields.map((field) => (
        <Text key={field.code} style={[cardStyles.body, { marginTop: 1 }]}>
          {`• ${fieldLine(field)}`}
        </Text>
      ))}
      <Text style={[cardStyles.body, { marginTop: 3 }]}>Hal yang perlu diperhatikan: {cluster.constraint}</Text>
      {cluster.note ? <Text style={[cardStyles.body, { color: theme.muted, marginTop: 2 }]}>{cluster.note}</Text> : null}
    </View>
  );
}

function ChoiceRow({ choice }: { choice: SswChoiceScore }) {
  const badge = choice.status_label ? ` [${choice.status_label}]` : '';
  return (
    <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]} wrap={false}>
      <Text style={cardStyles.cardTitle}>
        Pilihan {choice.order}. {choice.field_name}
        {badge}
      </Text>
      <Text style={[cardStyles.body, { marginTop: 2 }]}>Kluster: {choice.cluster_label}</Text>
      <Text style={[cardStyles.body, { marginTop: 1 }]}>
        Kecocokan kluster: {choice.cluster_match_display} (peringkat {choice.cluster_rank})
      </Text>
      <Text style={[cardStyles.body, { fontWeight: 'bold', marginTop: 2 }]}>{choice.choice_status}</Text>
    </View>
  );
}

export function SswSection({
  result,
  sectionNumber,
}: {
  result: { test_code?: string | null; test_name?: string | null; scoring_data?: unknown };
  sectionNumber: number;
}) {
  const model = sswReportModel(result.test_code, result.scoring_data);
  if (!model) return null;

  return (
    <SectionBlock accent={ACCENT} kicker={`Bagian Asesmen ${sectionNumber}`} title={model.title} subtitle={model.headline}>
      <Text style={[cardStyles.body, { marginBottom: 6 }]}>{model.clusterLevelNote}</Text>

      <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]} wrap={false}>
        <Text style={cardStyles.cardTitle}>Skor dimensi minat</Text>
        {model.dimensions.map((dimension) => (
          <Text key={dimension.key} style={[cardStyles.body, { marginTop: 1 }]}>
            {dimension.label}: {dimension.display}
          </Text>
        ))}
      </View>

      <Text style={cardStyles.sectionLabel}>3 kluster dengan kecocokan tertinggi</Text>
      {model.top3.map((cluster) => (
        <ClusterCard key={cluster.code} cluster={cluster} accent={ACCENT} />
      ))}

      <Text style={cardStyles.sectionLabel}>Urutan seluruh kluster</Text>
      <Text style={[cardStyles.body, { color: theme.muted, marginBottom: 4 }]}>
        Jika persentase sama, kluster yang lebih awal (A ke F) berada di peringkat lebih tinggi.
      </Text>
      {model.ranking.map((cluster) => (
        <Text key={cluster.code} style={[cardStyles.body, { marginBottom: 1 }]}>
          {`${cluster.rank}. ${cluster.label}: ${cluster.match_display}`}
        </Text>
      ))}

      <Text style={cardStyles.sectionLabel}>Pilihan peserta dibanding 3 kluster teratas</Text>
      <Text style={[cardStyles.body, { color: theme.muted, marginBottom: 4 }]}>
        Kolom kecocokan mengacu pada kluster bidang tersebut, bukan pada bidang itu sendiri.
      </Text>
      {model.choices.map((choice) => (
        <ChoiceRow key={choice.order} choice={choice} />
      ))}

      <Text style={{ fontSize: 8, color: theme.muted, marginTop: 2 }}>{model.constraintNote}</Text>
    </SectionBlock>
  );
}
