import { mkdirSync, writeFileSync } from 'node:fs';
import { renderToBuffer } from '@react-pdf/renderer';
import React from 'react';
import { UniversalPdfDocument } from '@/components/reports/ParticipantReport';
import {
  calculateBat23Score,
  calculateDass42Score,
  calculateHamaScore,
  calculateSrq20Score,
} from '@/lib/scoring/screening';

const participant = {
  full_name: 'Sari Wulandari',
  email: 'sari.wulandari@example.com',
  phone_number: '081234567890',
  position: 'Staf Operasional',
  company_name: 'PT Contoh Nusantara',
  campaign_title: 'Skrining 2026',
  status: 'COMPLETED',
  started_at: '2026-12-07T01:00:00.000Z',
  completed_at: '2026-12-07T01:40:00.000Z',
};

function answers(count: number, value: string | number, overrides: Record<string, string | number> = {}) {
  const filled: Record<string, string | number> = {};
  for (let index = 0; index < count; index += 1) filled[String(index)] = value;
  return { ...filled, ...overrides };
}

const samples = [
  {
    file: 'Preview_BAT23.pdf',
    test_code: 'bat23',
    test_name: 'Burnout Assessment Tool (BAT-23)',
    scoring_data: calculateBat23Score(answers(23, 'Kadang-kadang', { 0: 'Selalu', 1: 'Sering' })),
  },
  {
    file: 'Preview_DASS42.pdf',
    test_code: 'dass42',
    test_name: 'Depression Anxiety Stress Scales (DASS-42)',
    scoring_data: calculateDass42Score(answers(42, 'Kadang-kadang', { 1: 'Sangat sering', 3: 'Cukup sering' })),
  },
  {
    file: 'Preview_HAMA.pdf',
    test_code: 'hama',
    test_name: 'Hamilton Anxiety Rating Scale (HAM-A)',
    scoring_data: calculateHamaScore(answers(14, 2, { 0: 4, 6: 1 })),
  },
  {
    file: 'Preview_SRQ20.pdf',
    test_code: 'srq20',
    test_name: 'Self-Reporting Questionnaire (SRQ-20)',
    scoring_data: calculateSrq20Score(
      answers(20, 'TIDAK', {
        0: 'YA',
        5: 'YA',
        8: 'YA',
        10: 'YA',
        14: 'YA',
        15: 'YA',
        16: 'YA',
        17: 'YA',
      })
    ),
  },
];

async function main() {
  mkdirSync('/opt/cursor/artifacts', { recursive: true });
  for (const sample of samples) {
    if (!sample.scoring_data || (sample.scoring_data as { completed?: boolean }).completed === false) {
      throw new Error(`Sample scoring for ${sample.file} is incomplete`);
    }
    const buffer = await renderToBuffer(
      <UniversalPdfDocument
        participant={participant}
        results={[{ id: sample.test_code, test_code: sample.test_code, test_name: sample.test_name, scoring_data: sample.scoring_data }]}
      />
    );
    const output = `/opt/cursor/artifacts/${sample.file}`;
    writeFileSync(output, buffer);
    console.log(`wrote ${output} (${buffer.length} bytes)`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
