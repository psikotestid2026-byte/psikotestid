import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { screeningWebModel } from '@/lib/scoring/screening';
import { SectionBlock, cardStyles, theme } from '@/components/reports/v3/ReportShell';

const ACCENT = '#9f1239';

export function ScreeningSection({
  result,
  sectionNumber,
}: {
  result: { test_code?: string | null; test_name?: string | null; scoring_data?: unknown };
  sectionNumber: number;
}) {
  const model = screeningWebModel(result.test_code, result.scoring_data);
  if (!model) return null;

  return (
    <SectionBlock
      accent={ACCENT}
      kicker={`Bagian Asesmen ${sectionNumber}`}
      title={model.title}
      subtitle={model.headline}
    >
      {model.rows.map((row) => (
        <View key={row.label} style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]} wrap={false}>
          <Text style={cardStyles.cardTitle}>{row.label}</Text>
          <Text style={[cardStyles.body, { fontWeight: 'bold', marginTop: 2 }]}>{row.value}</Text>
          {row.note ? <Text style={[cardStyles.body, { color: theme.muted, marginTop: 2 }]}>{row.note}</Text> : null}
        </View>
      ))}

      {model.areaNote ? <Text style={{ fontSize: 8, color: theme.muted, marginBottom: 4 }}>{model.areaNote}</Text> : null}

      <Text style={{ fontSize: 8, color: theme.muted, marginTop: 2 }}>{model.disclaimer}</Text>
    </SectionBlock>
  );
}
