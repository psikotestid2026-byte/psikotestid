import { mkdirSync, writeFileSync } from 'node:fs';
import { renderToBuffer } from '@react-pdf/renderer';
import React from 'react';
import { UniversalPdfDocument } from '@/components/reports/ParticipantReport';
import { calculateSrq20Score } from '@/lib/scoring/screening';

const participant = {
  full_name: 'Sari Wulandari',
  email: 'sari.wulandari@example.com',
  phone_number: '081234567890',
  position: 'Staf Operasional',
  company_name: 'PT Contoh Nusantara',
  campaign_title: 'Skrining 2026',
  status: 'COMPLETED',
  date_of_birth: '1995-06-15',
  started_at: '2026-12-07T01:00:00.000Z',
  completed_at: '2026-12-07T02:00:00.000Z',
};

function answers(value: string, overrides: Record<string, string> = {}) {
  const filled: Record<string, string> = {};
  for (let index = 0; index < 20; index += 1) filled[String(index)] = value;
  return { ...filled, ...overrides };
}

const samples = [
  {
    file: '/tmp/Preview_SRQ_SehatMental.pdf',
    scoring_data: calculateSrq20Score(answers('TIDAK', { 0: 'YA', 1: 'YA' })),
  },
  {
    file: '/tmp/Preview_SRQ_ButuhDukungan.pdf',
    scoring_data: calculateSrq20Score(
      answers('TIDAK', {
        0: 'YA',
        1: 'YA',
        5: 'YA',
        8: 'YA',
        9: 'YA',
        13: 'YA',
        14: 'YA',
        16: 'YA',
      })
    ),
  },
];

async function main() {
  mkdirSync('/opt/cursor/artifacts', { recursive: true });
  for (const sample of samples) {
    if (!sample.scoring_data || sample.scoring_data.completed === false) {
      throw new Error(`Incomplete sample for ${sample.file}`);
    }
    const buffer = await renderToBuffer(
      <UniversalPdfDocument
        participant={participant}
        results={[
          {
            id: 'srq20',
            test_code: 'srq20',
            test_name: 'Self-Reporting Questionnaire (SRQ-20)',
            scoring_data: sample.scoring_data,
          },
        ]}
      />
    );
    writeFileSync(sample.file, buffer);
    console.log(sample.file, sample.scoring_data.category_label, sample.scoring_data.total, sample.scoring_data.critical_self_harm);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
