import React from 'react';
import { Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  buildClosingContent,
  CATATAN_KETERBATASAN,
  reportValidationLine,
} from '@/lib/reportTemplateV3';
import { PdfCandidateInfo } from '@/components/reports/PdfCandidateInfo';
import { IconHeading, SectionBlock, cardStyles, theme } from '@/components/reports/v3/ReportShell';

const COVER = '#1d4ed8';
const CLOSE = '#0f172a';
const CLOSE_SOFT = '#eef2f6';

const styles = StyleSheet.create({
  dateLine: { fontSize: 10, color: theme.ink, marginTop: 12 },
  signSpace: { height: 78 },
  expert: { fontSize: 10, fontWeight: 'bold', color: '#1D1D1D' },
});

export function CoverBlock({ participant }: { participant: Record<string, any> }) {
  return (
    <SectionBlock
      accent={COVER}
      kicker="Laporan Hasil Asesmen Psikologi"
      title={String(participant?.full_name || 'Kandidat')}
      subtitle="Laporan lengkap evaluasi talenta"
      lead={<PdfCandidateInfo participant={participant} />}
    />
  );
}

export function ClosingBlock({
  participant,
}: {
  participant: Record<string, any>;
}) {
  const closing = buildClosingContent(participant);
  return (
    <SectionBlock accent={CLOSE} kicker="Bagian Tambahan" title="Ringkasan & Rekomendasi">
      {closing.executive ? (
        <View style={[cardStyles.card, { backgroundColor: CLOSE_SOFT, borderTopColor: CLOSE }]}>
          <IconHeading accent={CLOSE} icon="1" title="Ringkasan eksekutif" />
          <Text style={cardStyles.body}>{closing.executive}</Text>
        </View>
      ) : null}
      {closing.recommendation ? (
        <View style={[cardStyles.card, { backgroundColor: CLOSE_SOFT, borderTopColor: CLOSE }]}>
          <IconHeading accent={CLOSE} icon="2" title="Rekomendasi pengembangan terpadu" />
          <Text style={cardStyles.body}>{closing.recommendation}</Text>
        </View>
      ) : null}
      <View style={[cardStyles.card, cardStyles.plain, { borderTopColor: CLOSE }]}>
        <IconHeading accent={CLOSE} icon="!" title="Catatan keterbatasan tes" />
        <Text style={cardStyles.body}>{CATATAN_KETERBATASAN}</Text>
      </View>
      <View wrap={false}>
        <Text style={styles.dateLine}>{reportValidationLine(participant)}</Text>
        <View style={styles.signSpace} />
        <Text style={styles.expert}>Expert ruangtes.theaim.id</Text>
      </View>
    </SectionBlock>
  );
}
