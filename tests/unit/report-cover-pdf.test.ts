import { inflateSync } from 'node:zlib';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToBuffer } from '@react-pdf/renderer';
import { UniversalPdfDocument } from '@/components/reports/ParticipantReport';

function decodeHex(hex: string): string {
  let out = '';
  for (let i = 0; i < hex.length; i += 2) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
  }
  return out;
}

function pdfText(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  const chunks = [raw];
  const streams = raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g);
  for (const match of streams) {
    try {
      chunks.push(inflateSync(Buffer.from(match[1], 'latin1')).toString('latin1'));
    } catch {
      // Not a flate stream.
    }
  }
  const source = chunks.join('\n');
  const parts: string[] = [];
  for (const show of source.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
    let word = '';
    for (const hex of show[1].matchAll(/<([0-9A-Fa-f]+)>/g)) word += decodeHex(hex[1]);
    if (word) parts.push(word);
  }
  for (const literal of source.matchAll(/\(((?:\\\)|[^)])*)\)\s*Tj/g)) {
    parts.push(literal[1].replace(/\\([()\\])/g, '$1'));
  }
  return parts.join('\n');
}

const baseParticipant = {
  full_name: 'Sari Wulandari',
  email: 'sari@example.com',
  phone_number: '081234567890',
  position: 'Supervisor Operasional',
  date_of_birth: '1996-12-20',
  city: 'Bandung',
  company_name: 'PT Contoh',
  curriculum_name: 'KURIKULUM-SENTINEL',
  campaign_title: 'SESI-UJIAN-SENTINEL',
  status: 'COMPLETED',
  started_at: '2026-10-16T01:00:00.000Z',
  completed_at: '2026-10-16T01:42:00.000Z',
  unit_work: 'Operasional',
  recommendation_status: 'DIREKOMENDASIKAN',
};

async function renderReport(campaignMode: string, hideRecommendation: boolean) {
  const buffer = await renderToBuffer(
    createElement(UniversalPdfDocument, {
      participant: { ...baseParticipant, campaign_mode: campaignMode },
      results: [],
      hideRecommendation,
    }) as Parameters<typeof renderToBuffer>[0]
  );
  return pdfText(buffer);
}

describe('participant report candidate block', () => {
  it.each([
    ['OPEN', false],
    ['OPEN', true],
    ['MANDATORY_BUNDLE', false],
    ['MANDATORY_BUNDLE', true],
  ] as const)('renders %s hideRecommendation=%s without kurikulum or sesi ujian', async (mode, hide) => {
    const text = await renderReport(mode, hide);
    expect(text).toContain('INFORMASI KANDIDAT');
    expect(text).toContain('NAMA');
    expect(text).toContain('Sari Wulandari');
    expect(text).toContain('NO. TELEPON');
    expect(text).toContain('081234567890');
    expect(text).toContain('POSISI');
    expect(text).toContain('Supervisor Operasional');
    expect(text).toContain('TANGGAL LAHIR');
    expect(text).toMatch(/20\s+Desember\s+1996/);
    expect(text).toContain('KOTA DOMISILI');
    expect(text).toContain('Bandung');
    expect(text).toContain('PERUSAHAAN');
    expect(text).toContain('PT Contoh');
    expect(text).toContain('EMAIL');
    expect(text).toContain('USIA');
    expect(text).toMatch(/29\s+tahun/);
    expect(text).toContain('TANGGAL ASESMEN');
    expect(text).toMatch(/16\s+Oktober 2026/);
    expect(text.toUpperCase()).toContain('ASESMEN PSIKOLOGI');
    expect(text.toLowerCase()).not.toMatch(/psikotes|psikotest/);
    expect(text.toLowerCase()).not.toMatch(/ujian/);
    expect(text).not.toContain('Kurikulum');
    expect(text).not.toContain('KURIKULUM');
    expect(text).not.toContain('KURIKULUM-SENTINEL');
    expect(text).not.toContain('Sesi ujian');
    expect(text).not.toContain('SESI UJIAN');
    expect(text).not.toContain('SESI-UJIAN-SENTINEL');
    if (mode === 'MANDATORY_BUNDLE' && !hide) {
      expect(text).toContain('Kesimpulan Akhir Asesmen');
    } else {
      expect(text).not.toContain('Kesimpulan Akhir Asesmen');
    }
  });
});
