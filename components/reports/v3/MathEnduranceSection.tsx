import React from 'react';
import { Line, Polyline, Svg, Text, View } from '@react-pdf/renderer';
import { mathEnduranceReportModel } from '@/lib/scoring/mathEndurance';
import { SectionBlock, cardStyles, theme } from '@/components/reports/v3/ReportShell';

const ACCENT = '#1d4ed8';
const CHART_WIDTH = 500;
const CHART_HEIGHT = 150;
const PAD_LEFT = 28;
const PAD_RIGHT = 10;
const PAD_TOP = 10;
const PAD_BOTTOM = 22;

function chartPoints(values: number[], maxValue: number): string {
  const innerW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const innerH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  return values
    .map((value, index) => {
      const x = PAD_LEFT + (innerW * index) / Math.max(values.length - 1, 1);
      const y = PAD_TOP + innerH - (innerH * value) / Math.max(maxValue, 1);
      return `${x},${y}`;
    })
    .join(' ');
}

export function MathEnduranceSection({
  result,
  sectionNumber,
}: {
  result: { test_code?: string | null; test_name?: string | null; scoring_data?: unknown };
  sectionNumber: number;
}) {
  const model = mathEnduranceReportModel(result.test_code, result.scoring_data);
  if (!model) return null;

  const correct = model.blocks.map((block) => block.correct);
  const wrong = model.blocks.map((block) => block.wrong);
  const maxValue = Math.max(1, ...correct, ...wrong);

  return (
    <SectionBlock
      accent={ACCENT}
      kicker={`Bagian Asesmen ${sectionNumber}`}
      title={model.title}
      subtitle={model.whatItMeasures}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {model.indicators.map((indicator) => (
          <View
            key={indicator.label}
            style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT, width: '48%' }]}
            wrap={false}
          >
            <Text style={cardStyles.cardTitle}>{indicator.label}</Text>
            <Text style={[cardStyles.body, { fontWeight: 'bold', marginTop: 2 }]}>{indicator.value}</Text>
            <Text style={[cardStyles.body, { color: theme.muted, marginTop: 1 }]}>{indicator.category}</Text>
          </View>
        ))}
      </View>

      <Text style={cardStyles.sectionLabel}>{model.chartTitle}</Text>
      <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]} wrap={false}>
        <Svg width={CHART_WIDTH} height={CHART_HEIGHT} viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}>
          <Line
            x1={PAD_LEFT}
            y1={CHART_HEIGHT - PAD_BOTTOM}
            x2={CHART_WIDTH - PAD_RIGHT}
            y2={CHART_HEIGHT - PAD_BOTTOM}
            stroke="#cbd5e1"
            strokeWidth={1}
          />
          <Polyline points={chartPoints(correct, maxValue)} fill="none" stroke="#2563eb" strokeWidth={2} />
          <Polyline points={chartPoints(wrong, maxValue)} fill="none" stroke="#dc2626" strokeWidth={2} />
        </Svg>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18 }}>
          {model.blocks.map((block) => (
            <Text key={block.block} style={{ fontSize: 7, color: theme.muted }}>
              B{block.block}
            </Text>
          ))}
        </View>
        <Text style={[cardStyles.body, { marginTop: 4 }]}>Biru: Benar · Merah: Salah</Text>
      </View>

      {model.chartNotes.map((note) => (
        <Text key={note} style={[cardStyles.body, { color: theme.muted, marginBottom: 2 }]}>
          {note}
        </Text>
      ))}

      <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT, marginTop: 6 }]} wrap={false}>
        <Text style={cardStyles.cardTitle}>Interpretasi</Text>
        <Text style={[cardStyles.body, { marginTop: 2 }]}>{model.interpretation}</Text>
      </View>

      {model.candidateTypes.map((type) => (
        <View key={type.name} style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT }]} wrap={false}>
          <Text style={cardStyles.cardTitle}>{type.name}</Text>
          <Text style={[cardStyles.body, { marginTop: 2 }]}>Interpretasi Perilaku Kerja: {type.interpretation}</Text>
        </View>
      ))}
    </SectionBlock>
  );
}
