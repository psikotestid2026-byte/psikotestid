import React from 'react';
import { Link, Text, View } from '@react-pdf/renderer';
import { buildScreeningRecommendation } from '@/lib/scoring/screeningRecommendation';
import { consultWhatsAppUrl } from '@/lib/site-config';
import { SectionBlock, cardStyles } from '@/components/reports/v3/ReportShell';

const ACCENT = '#0f172a';

export function ScreeningRecommendation({
  results,
}: {
  results: { test_code?: string | null; scoring_data?: unknown }[];
}) {
  const model = buildScreeningRecommendation(results);
  if (!model) return null;

  return (
    <SectionBlock accent={ACCENT} kicker="Penutup" title="Rekomendasi">
      {model.paragraphs.map((paragraph) => (
        <View key={paragraph.code} style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]} wrap={false}>
          <Text style={cardStyles.cardTitle}>{paragraph.title}</Text>
          <Text style={[cardStyles.body, { marginTop: 3 }]}>{paragraph.text}</Text>
        </View>
      ))}
      {model.criticalNote ? (
        <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: '#b91c1c' }]} wrap={false}>
          <Text style={cardStyles.body}>{model.criticalNote}</Text>
        </View>
      ) : null}
      <View wrap={false}>
        <Text style={[cardStyles.body, { marginTop: 4 }]}>{model.cta}</Text>
        <Link src={consultWhatsAppUrl()} style={{ fontSize: 9, color: '#1d4ed8', marginTop: 4, textDecoration: 'underline' }}>
          {model.whatsappLabel}
        </Link>
      </View>
    </SectionBlock>
  );
}
