import React from 'react';
import { Text, View, StyleSheet } from '@react-pdf/renderer';
import { coverFields } from '@/lib/reportTemplateV3';
import { theme } from '@/components/reports/v3/ReportShell';

const styles = StyleSheet.create({
  label: {
    fontSize: 8,
    color: theme.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  info: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 8,
  },
  infoCell: {
    width: '50%',
    paddingVertical: 4,
    paddingRight: 8,
    borderBottomWidth: 0.4,
    borderBottomColor: theme.line,
  },
  infoLabel: {
    fontSize: 6.5,
    color: theme.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoValue: { fontSize: 8.5, fontWeight: 'bold', color: theme.ink },
});

/** Informasi Kandidat box shared by every test report. */
export function PdfCandidateInfo({ participant }: { participant: Record<string, any> }) {
  const fields = coverFields(participant);
  return (
    <View>
      <Text style={styles.label}>Informasi Kandidat</Text>
      <View style={styles.info}>
        {fields.map((field) => (
          <View key={field.label} style={styles.infoCell}>
            <Text style={styles.infoLabel}>{field.label}</Text>
            <Text style={styles.infoValue}>{field.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
