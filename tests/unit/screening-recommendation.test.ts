import { describe, expect, it } from 'vitest';
import { assessmentAgeText } from '@/lib/reportTemplateV3';
import { buildScreeningRecommendation } from '@/lib/scoring/screeningRecommendation';
import { CONSULT_WA_NUMBER, consultWhatsAppLabel } from '@/lib/site-config';
import { planWelcomeNext, redirectForMissingOpening } from '@/lib/participantOpening';

function row(code: string, category: string, label: string, extra: Record<string, unknown> = {}) {
  return {
    test_code: code,
    scoring_data: {
      completed: true,
      category,
      category_label: label,
      total: 1,
      total_display: '1',
      disclaimer: 'Hasil ini merupakan alat skrining tingkat keparahan gejala, bukan diagnosis klinis.',
      ...extra,
    },
  };
}

describe('screening recommendation', () => {
  it('uses one calm paragraph per category and a theaim.id consult link', () => {
    const cases = [
      row('bat23', 'rendah', 'Rendah'),
      row('bat23', 'rata_rata', 'Rata-rata'),
      row('bat23', 'tinggi', 'Tinggi'),
      row('bat23', 'sangat_tinggi', 'Sangat tinggi'),
      row('dass42', 'normal', 'Normal'),
      row('dass42', 'ringan', 'Ringan'),
      row('dass42', 'sedang', 'Sedang'),
      row('dass42', 'parah', 'Parah'),
      row('dass42', 'sangat_parah', 'Sangat parah'),
      row('hama', 'ringan', 'Ringan (<30%)'),
      row('hama', 'ringan_sedang', 'Ringan hingga sedang (31%-43%)'),
      row('hama', 'sedang_parah', 'Sedang hingga parah (44%-54%)'),
      row('hama', 'parah', 'Parah (55%-100%)'),
      row('srq20', 'sehat_mental', 'Sehat Mental'),
      row('srq20', 'kurang_sehat_mental', 'Butuh Dukungan Praktisi'),
    ];
    for (const sample of cases) {
      const model = buildScreeningRecommendation([sample]);
      expect(model?.paragraphs).toHaveLength(1);
      const text = model?.paragraphs[0].text || '';
      expect(text.length).toBeGreaterThan(40);
      expect(text).not.toMatch(/[—–]/);
      expect(model?.cta).toMatch(/theaim\.id/);
    }
    expect(consultWhatsAppLabel()).toBe('WhatsApp: 0819-9955-4599 (wa.me/6281999554599)');
    expect(CONSULT_WA_NUMBER).toBe('6281999554599');
  });

  it('keeps the second SRQ category calm and does not name a single item', () => {
    const model = buildScreeningRecommendation([
      row('srq20', 'kurang_sehat_mental', 'Butuh Dukungan Praktisi', { critical_self_harm: true }),
    ]);
    const text = model?.paragraphs[0].text || '';
    expect(text).toContain('Butuh Dukungan Praktisi');
    expect(text).toMatch(/dukungan/i);
    expect(JSON.stringify(model)).not.toMatch(/butir 17|mengakhiri hidup|Kurang Sehat|FLAG/i);
    expect(model?.whatsappLabel).toContain('wa.me/6281999554599');
  });
});

describe('screening biodata and age', () => {
  it('uses one Data Diri step for open sessions, bundles, and clinician wait', () => {
    expect(
      planWelcomeNext({
        isBundle: false,
        hasParticipant: false,
        phone_number: null,
        position: null,
        date_of_birth: null,
      })
    ).toBe('biodata');
    expect(
      planWelcomeNext({
        isBundle: true,
        hasParticipant: true,
        status: 'RUNNING',
        phone_number: '081234567890',
        position: 'Staf',
        date_of_birth: '',
      })
    ).toBe('biodata');
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'clinician_wait',
        isBundle: true,
        hasParticipant: true,
        phone_number: '081234567890',
        position: 'Staf',
        date_of_birth: '',
      })
    ).toEqual({ stage: 'biodata', resumeStage: 'clinician_wait' });
    expect(
      redirectForMissingOpening({
        status: 'RUNNING',
        stage: 'questions',
        isBundle: false,
        hasParticipant: true,
        full_name: 'Sari',
        email: 'sari@example.com',
        phone_number: '081234567890',
        position: 'Staf',
        company_name: 'PT Contoh',
        date_of_birth: '1995-06-15',
        city: 'Bandung',
        profile_confirmed_at: '2026-12-01T00:00:00.000Z',
      })
    ).toBeNull();
  });

  it('computes age from the birth date and the assessment date', () => {
    expect(
      assessmentAgeText({
        date_of_birth: '1995-06-15',
        completed_at: '2026-12-07T02:00:00.000Z',
      })
    ).toBe('31 tahun');
  });
});
