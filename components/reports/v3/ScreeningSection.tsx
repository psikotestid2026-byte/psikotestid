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
      {model.critical ? (
        <View
          style={{
            backgroundColor: '#b91c1c',
            borderRadius: 6,
            paddingVertical: 8,
            paddingHorizontal: 8,
            marginBottom: 6,
          }}
        >
          <Text style={{ color: '#ffffff', fontSize: 10, fontWeight: 'bold' }}>FLAG KRITIS</Text>
          <Text style={{ color: '#ffffff', fontSize: 8.5, marginTop: 2 }}>
            Butir 17 dijawab Ya: terdapat pemikiran untuk mengakhiri hidup.
          </Text>
        </View>
      ) : null}

      {model.rows.map((row) => (
        <View key={row.label} style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]} wrap={false}>
          <Text style={cardStyles.cardTitle}>{row.label}</Text>
          <Text style={[cardStyles.body, { fontWeight: 'bold', marginTop: 2 }]}>{row.value}</Text>
          {row.note ? <Text style={[cardStyles.body, { color: theme.muted, marginTop: 2 }]}>{row.note}</Text> : null}
        </View>
      ))}

      {model.areaNote ? <Text style={{ fontSize: 8, color: theme.muted, marginBottom: 4 }}>{model.areaNote}</Text> : null}

      {model.yesItems.length > 0 ? (
        <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]}>
          <Text style={cardStyles.cardTitle}>Butir yang dijawab Ya</Text>
          {model.yesItems.map((item) => (
            <Text key={item.number} style={[cardStyles.body, { marginTop: 2 }]}>
              {item.number}. {item.text}
            </Text>
          ))}
        </View>
      ) : null}

      {model.referral ? (
        <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: '#b45309' }]} wrap={false}>
          <Text style={cardStyles.body}>{model.referral}</Text>
        </View>
      ) : null}

      <Text style={{ fontSize: 8, color: theme.muted, marginTop: 2 }}>{model.disclaimer}</Text>
    </SectionBlock>
  );
}
