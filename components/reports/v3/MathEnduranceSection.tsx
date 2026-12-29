import React from 'react';
import { Line, Polyline, Svg, Text as SvgText, Text, View } from '@react-pdf/renderer';
import { mathEnduranceReportModel } from '@/lib/scoring/mathEndurance';
import { SectionBlock, cardStyles, theme } from '@/components/reports/v3/ReportShell';

const ACCENT = '#1d4ed8';
const CHART_WIDTH = 500;
const CHART_HEIGHT = 168;
const PAD_LEFT = 32;
const PAD_RIGHT = 10;
const PAD_TOP = 12;
const PAD_BOTTOM = 24;

function chartScale(maxValue: number): number {
  if (maxValue <= 5) return 5;
  if (maxValue <= 10) return 10;
  if (maxValue <= 20) return 20;
  if (maxValue <= 30) return 30;
  return Math.ceil(maxValue / 10) * 10;
}

function chartPoints(values: number[], scaleMax: number): string {
  const innerW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const innerH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  return values
    .map((value, index) => {
      const x = PAD_LEFT + (innerW * index) / Math.max(values.length - 1, 1);
      const y = PAD_TOP + innerH - (innerH * value) / Math.max(scaleMax, 1);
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
  const scaleMax = chartScale(Math.max(1, ...correct, ...wrong));
  const ticks = [0, scaleMax / 2, scaleMax];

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
          {ticks.map((tick) => {
            const innerH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
            const y = PAD_TOP + innerH - (innerH * tick) / scaleMax;
            return (
              <Line
                key={tick}
                x1={PAD_LEFT}
                y1={y}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth={1}
              />
            );
          })}
          {ticks.map((tick) => {
            const innerH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
            const y = PAD_TOP + innerH - (innerH * tick) / scaleMax;
            return (
              <SvgText key={`label-${tick}`} x={4} y={y + 3} style={{ fontSize: 7, fill: '#64748b' }}>
                {String(tick)}
              </SvgText>
            );
          })}
          <Polyline points={chartPoints(correct, scaleMax)} fill="none" stroke="#2563eb" strokeWidth={2} />
          <Polyline points={chartPoints(wrong, scaleMax)} fill="none" stroke="#dc2626" strokeWidth={2} />
        </Svg>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 28, paddingRight: 8 }}>
          {model.blocks.map((block) => (
            <Text key={block.block} style={{ fontSize: 7, color: theme.muted }}>
              B{block.block}
            </Text>
          ))}
        </View>
        <Text style={[cardStyles.body, { marginTop: 4 }]}>Biru: Benar · Merah: Salah · Skala 0–{scaleMax}</Text>
        <View style={{ flexDirection: 'row', marginTop: 6 }}>
          <Text style={{ width: 42, fontSize: 7, fontWeight: 'bold' }}>Blok</Text>
          {model.blocks.map((block) => (
            <Text key={`h-${block.block}`} style={{ flex: 1, fontSize: 7, textAlign: 'center', fontWeight: 'bold' }}>
              B{block.block}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Text style={{ width: 42, fontSize: 7, color: '#2563eb' }}>Benar</Text>
          {model.blocks.map((block) => (
            <Text key={`c-${block.block}`} style={{ flex: 1, fontSize: 7, textAlign: 'center' }}>
              {block.correct}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Text style={{ width: 42, fontSize: 7, color: '#dc2626' }}>Salah</Text>
          {model.blocks.map((block) => (
            <Text key={`w-${block.block}`} style={{ flex: 1, fontSize: 7, textAlign: 'center' }}>
              {block.wrong}
            </Text>
          ))}
        </View>
      </View>

      {model.chartNotes.map((note) => (
        <Text key={note} style={[cardStyles.body, { color: theme.muted, marginBottom: 2 }]}>
          {note}
        </Text>
      ))}

      <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: ACCENT, marginTop: 6 }]}>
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
