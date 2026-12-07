import { describe, expect, it } from 'vitest';
import { calculateBigFiveScore } from '@/lib/scoring/bigfive';
import {
  assessmentAgeText,
  assessmentMoment,
  buildClosingContent,
  bigFiveBars,
  CATATAN_KETERBATASAN,
  coverFields,
  DISC_AXIS_MAX,
  DISC_AXIS_MIN,
  discSectionModel,
  formatDecimal,
  formatIdDateTime,
  formatPercent,
  formatReportDate,
  reportValidationLine,
  hasilUtama,
  msdtSectionModel,
  orderCoverResults,
  orderDetailResults,
  papiSectionModel,
  papiZone,
  showsClosingSection,
  sessionStatusLabel,
  wptGaugeAngle,
  wptSectionModel,
  WPT_NORM_MAX,
  WPT_NORM_MIN,
} from '@/lib/reportTemplateV3';

describe('report number formatting', () => {
  it('drops the decimal on integers and keeps one comma decimal otherwise', () => {
    expect(formatDecimal(57.5)).toBe('57,5');
    expect(formatDecimal(57.54)).toBe('57,5');
    expect(formatDecimal(57.55)).toBe('57,6');
    expect(formatDecimal(120)).toBe('120');
    expect(formatDecimal(7)).toBe('7');
    expect(formatDecimal(-8)).toBe('-8');
    expect(formatDecimal(-8.2)).toBe('-8,2');
    expect(formatDecimal('33.33')).toBe('33,3');
    expect(formatDecimal(null)).toBe('-');
    expect(formatDecimal('')).toBe('-');
    expect(formatDecimal('abc')).toBe('-');
  });

  it('renders percentages without a space', () => {
    expect(formatPercent(57.5)).toBe('57,5%');
    expect(formatPercent(33.333)).toBe('33,3%');
    expect(formatPercent(100)).toBe('100%');
    expect(formatPercent(50)).toBe('50%');
    expect(formatPercent(undefined)).toBe('-');
  });

  it('formats the validation date and prefixes a stored city', () => {
    expect(formatReportDate('2026-10-19T02:00:00.000Z')).toBe('19 Oktober 2026');
    expect(formatReportDate(null)).toBe('-');
    expect(reportValidationLine({ city: 'Bandung', completed_at: '2026-10-19T02:00:00.000Z' })).toBe(
      'Bandung, 19 Oktober 2026'
    );
    expect(reportValidationLine({ completed_at: '2026-10-16T01:42:00.000Z' })).toBe('16 Oktober 2026');
    expect(reportValidationLine({}, new Date('2026-10-19T02:00:00.000Z'))).toBe('19 Oktober 2026');
  });

  it('formats Jakarta session times', () => {
    expect(formatIdDateTime('2026-10-16T01:00:00.000Z')).toBe('Jumat, 16 Oktober 2026 - 08:00 WIB');
    expect(formatIdDateTime(null)).toBe('-');
    expect(formatIdDateTime('bukan-tanggal')).toBe('-');
  });

  it('maps session status into Indonesian labels', () => {
    expect(sessionStatusLabel('COMPLETED')).toBe('Selesai');
    expect(sessionStatusLabel('RUNNING')).toBe('Berjalan');
    expect(sessionStatusLabel('')).toBe('-');
  });
});

describe('report v3 view model', () => {
  it('keeps the platform DISC axis instead of -18..18', () => {
    expect(DISC_AXIS_MIN).toBe(-16);
    expect(DISC_AXIS_MAX).toBe(18);
  });

  it('builds DISC cards from the kamus calcType and section 5 fallback', () => {
    const model = discSectionModel({
      g1: { D: 1, I: 5, S: -1, C: -6 },
      g2: { D: 1, I: 7, S: -2, C: 2 },
      g3: { D: -0.5, I: 1, S: -4, C: -4 },
    });

    expect(model.graphs.map((graph) => graph.code)).toEqual(['I-D', 'I-C-D', 'I']);
    expect(model.graphs.map((graph) => graph.kodeText)).toEqual(['I-D', 'I-C-D', 'I MURNI']);
    expect(model.graphs.map((graph) => graph.patternName)).toEqual([
      'PERSUADER / CONVINCER',
      'LEADER / DECISIVE',
      'COMMUNICATOR',
    ]);
    expect(model.graphs.map((graph) => graph.matchedCode)).toEqual(['I-D', 'I-C-D', 'I']);
    expect(model.graphs[0].values).toEqual({ D: 1, I: 5, S: -1, C: -6 });
    expect(model.blocks.map((block) => block.code)).toEqual(['I-D', 'I-C-D', 'I']);
    expect(model.blocks[0].description.startsWith('Persuader / Convincer atau dominan I-D')).toBe(true);
    expect(model.blocks[0].jobs).toEqual([
      'Manajer Toko Retail',
      'Manajer Gedung Pertunjukan',
      'Petugas Bantuan Hukum',
      'Public Relations Representative',
      'Pengacara',
      'Manajer Sales & Service',
    ]);
    expect(model.blocks[0].characteristics).toEqual([]);
    expect(model.blocks[1].jobs).toEqual([
      'Manajer teknik',
      'Manajer keuangan',
      'Konsultan',
      'Project Engineer',
      'Sales Engineer',
      'Trainer atau dosen',
    ]);
    expect(model.blocks[1].cautions).toEqual([]);
    expect(model.blocks[2].patternName).toBe('COMMUNICATOR');
    expect(model.traits.dims).toEqual(['I']);
    expect(model.development.items[0]).toBe('Berkonsentrasi pada tugas');
    expect(JSON.stringify(model)).not.toContain('Selasmawati');
    expect(JSON.stringify(model)).not.toContain('{nama}');
  });

  it('formats Big Five bars from platform percent, category, and narrative', () => {
    const scoring = calculateBigFiveScore({
      0: '4',
      1: '2',
      2: '5',
      3: '2',
      4: '4',
    });
    const bars = bigFiveBars(scoring.dimensions);
    expect(bars.map((bar) => bar.code)).toEqual(['E', 'A', 'C', 'N', 'O']);
    expect(bars[0].percentText).toMatch(/^\d+(,\d)?%$/);
    expect(bars[0].category).toBe(scoring.dimensions.E.category);
    expect(bars[0].narrative).toBe(scoring.dimensions.E.narrative);
    expect(bars.some((bar) => 'raw' in bar)).toBe(false);
  });

  it('lays out PAPI by Indonesian category with score/9 bars and drops the 90 total', () => {
    const model = papiSectionModel({
      scores: { N: 7, G: 5, A: 3, L: 8, P: 4, I: 1, T: 3, V: 6, X: 7, S: 5, B: 1, O: 6, R: 3, D: 5, C: 5, Z: 4, E: 4, K: 6, F: 4, W: 3 },
      totalScore: 90,
    }, 'Selasmawati');
    expect(model.groups.map((group) => group.category)).toEqual([
      'Arah Kerja',
      'Kepemimpinan',
      'Aktivitas Kerja',
      'Sifat Sosial',
      'Gaya Kerja',
      'Temperamen',
      'Kepatuhan',
    ]);
    const leadership = model.groups[1].rows[0];
    expect(leadership.name).toBe('Leadership Role');
    expect(leadership.zone).toBe('High');
    expect(leadership.scoreText).toBe('8');
    expect(leadership.fraction).toBeCloseTo(8 / 9);
    expect(papiZone(3)).toBe('Low');
    expect(papiZone(4)).toBe('Middle');
    expect(papiZone(5)).toBe('Middle');
    expect(papiZone(6)).toBe('High');
    expect(papiZone(0)).toBe('Low');
    expect(model.high.map((item) => item.code)).toEqual(['L', 'N', 'X', 'V', 'O', 'K']);
    expect(model.low.map((item) => item.code)).toEqual(['I', 'B', 'A', 'T', 'R', 'W']);
    expect(model.highParagraph.startsWith('Selasmawati cenderung dominan, mengambil inisiatif, dan percaya diri memimpin kelompok.')).toBe(true);
    expect(model.highParagraph).toContain('Selain itu, ia sangat termotivasi oleh apresiasi, pujian, dan sorotan publik.');
    expect(model.highParagraph).toContain('Ia bersifat asertif, kompetitif, dan berani bersikap konfrontatif demi keyakinannya.');
    expect(model.lowParagraph.startsWith('Di sisi lain, ia cenderung ragu-ragu atau membutuhkan waktu lama untuk mempertimbangkan keputusan.')).toBe(true);
    expect(model.lowParagraph).toContain('Ia bersifat individualis dan mandiri, tidak terlalu tergantung pada kelompok.');
    expect(model.highParagraph).not.toMatch(/skor|Pada aspek/);
    expect(model.lowParagraph).not.toMatch(/skor|Pada aspek/);
    expect(model.high.find((item) => item.code === 'L')?.narrative).toBe(
      'Cenderung dominan, mengambil inisiatif, dan percaya diri memimpin kelompok.'
    );
    expect(model.low.find((item) => item.code === 'A')?.narrative).toBe(
      'Kurang terdorong untuk bersaing secara performa atau berprestasi menonjol.'
    );
    expect(model.high.some((item) => item.code === 'G')).toBe(false);
    expect(model.low.some((item) => item.code === 'P')).toBe(false);
    const rendered = `${model.highParagraph}\n${model.lowParagraph}`;
    expect(rendered).not.toContain('Peran Kepemimpinan');
    expect(rendered).not.toContain('Ketekunan Menyelesaikan Tugas');
    expect(rendered).not.toContain('90');
    expect(model.groups.flatMap((group) => group.rows).map((row) => row.name)).not.toContain('Peran Kepemimpinan');
    expect(model.ringkasan).not.toMatch(/90/);
  });

  it('places the WPT needle from the norm score and never labels it IQ', () => {
    expect(WPT_NORM_MIN).toBe(59);
    expect(WPT_NORM_MAX).toBe(146);
    expect(wptGaugeAngle(59)).toBeCloseTo(-90);
    expect(wptGaugeAngle(146)).toBeCloseTo(90);
    expect(wptGaugeAngle(120)).toBeCloseTo(((120 - 59) / (146 - 59)) * 180 - 90);
    expect(wptGaugeAngle(null)).toBeNull();
    expect(wptGaugeAngle(20)).toBeCloseTo(-90);
    expect(wptGaugeAngle(200)).toBeCloseTo(90);

    const model = wptSectionModel({ score: '120', raw_score: 30, iq: 120, label: 'Superior', description: 'Kapasitas analitis sangat baik.' });
    expect(model.scoreText).toBe('120');
    expect(model.narrative).toBe('Kapasitas analitis sangat baik.');
    expect(JSON.stringify(model)).not.toMatch(/IQ|Superior|30/);
    expect(hasilUtama('wpt', { score: '120', iq: 120 })).toBe('Skor Kognitif: 120');
    expect(hasilUtama('msdt', { dominantType: 'Ds', dominantLabel: 'Ds - Deserter' })).toBe('Ds - Deserter');
    expect(hasilUtama('papi', { dominantLabel: 'L - Leadership Role', dominantType: 'Leadership Role' })).toBe(
      'L - Leadership Role'
    );
  });

  it('keeps MSDT to the dominant style and its interpretation', () => {
    const model = msdtSectionModel({ dominantType: 'Ds', dominantLabel: 'Ds - Deserter' });
    expect(model.code).toBe('Ds');
    expect(model.name).toBe('Deserter');
    expect(model.narrative).toMatch(/laisser-faire/);
    expect(model).not.toHaveProperty('kekuatan');
    expect(model).not.toHaveProperty('scores');
  });

  it('orders the five v3 tests before legacy sections and keeps skipped tests on the cover', () => {
    const rows = [
      { test_code: 'mbti' },
      { test_code: 'wpt' },
      { test_code: 'ist' },
      { test_code: 'disc' },
      { test_code: 'papi' },
    ];
    expect(orderDetailResults(rows.filter((row) => row.test_code !== 'ist')).map((row) => row.test_code)).toEqual([
      'disc',
      'papi',
      'wpt',
      'mbti',
    ]);
    expect(orderCoverResults(rows).map((row) => row.test_code)).toEqual(['disc', 'papi', 'wpt', 'mbti', 'ist']);
  });

  it('keeps one platform executive summary and does not invent one per test', () => {
    const fromSummaries = buildClosingContent({});
    expect(fromSummaries.executive).toBeNull();
    expect(fromSummaries.recommendation).toBeNull();

    const fromPlatform = buildClosingContent({
      ringkasan_eksekutif: 'Narasi platform.',
      rekomendasi: 'Rekomendasi platform.',
    });
    expect(fromPlatform.executive).toBe('Narasi platform.');
    expect(fromPlatform.recommendation).toBe('Rekomendasi platform.');
    expect(CATATAN_KETERBATASAN).toMatch(/satu-satunya dasar keputusan/);
    expect(showsClosingSection([{ test_code: 'papi' }])).toBe(false);
    expect(showsClosingSection([{ test_code: 'PAPI' }, { test_code: 'disc' }])).toBe(true);
    expect(showsClosingSection([{ test_code: 'wpt' }])).toBe(true);
    expect(showsClosingSection([])).toBe(true);
    expect(showsClosingSection([{ test_code: 'bat23' }, { test_code: 'srq20' }])).toBe(false);
    expect(showsClosingSection([{ test_code: 'disc' }, { test_code: 'hama' }])).toBe(true);
  });

  it('reads cover fields that exist and leaves missing ones blank', () => {
    const fields = Object.fromEntries(
      coverFields({
        full_name: 'Sari Wulandari',
        email: 'sari@example.com',
        phone_number: '081234567890',
        company_name: 'PT Contoh',
        city: 'Bandung',
        date_of_birth: '1996-12-20',
        curriculum_name: 'KURIKULUM-SENTINEL',
        campaign_title: 'SESI-UJIAN-SENTINEL',
        status: 'COMPLETED',
        started_at: '2026-10-16T01:00:00.000Z',
        completed_at: '2026-10-16T01:42:00.000Z',
      }).map((field) => [field.label, field.value])
    );
    expect(fields.NAMA).toBe('Sari Wulandari');
    expect(fields.Email).toBe('sari@example.com');
    expect(fields['No. Telepon']).toBe('081234567890');
    expect(fields.Posisi).toBe('-');
    expect(fields['Tanggal Lahir']).toBe('20 Desember 1996');
    expect(fields['Kota Domisili']).toBe('Bandung');
    expect(fields.Perusahaan).toBe('PT Contoh');
    expect(fields['Kurikulum']).toBeUndefined();
    expect(fields['Sesi ujian']).toBeUndefined();
    expect(JSON.stringify(fields)).not.toContain('KURIKULUM-SENTINEL');
    expect(JSON.stringify(fields)).not.toContain('SESI-UJIAN-SENTINEL');
    expect(fields.Status).toBe('Selesai');
    expect(fields['Mulai ujian']).toBeUndefined();
    expect(fields['Selesai ujian']).toBeUndefined();
    expect(fields.Usia).toBe('29 tahun');
    expect(fields['Tanggal Asesmen']).toBe('16 Oktober 2026');
    expect(JSON.stringify(fields).toLowerCase()).not.toContain('ujian');
  });

  it('shows age in years at the assessment date and waits for a later birthday', () => {
    const assessed = {
      started_at: '2026-01-02T01:00:00.000Z',
      completed_at: '2026-10-16T01:42:00.000Z',
    };
    expect(formatReportDate(assessmentMoment(assessed))).toBe('16 Oktober 2026');
    expect(formatReportDate(assessmentMoment({ started_at: '2026-01-02T01:00:00.000Z' }))).toBe('2 Januari 2026');
    expect(assessmentAgeText({ ...assessed, date_of_birth: '2000-12-20' })).toBe('25 tahun');
    expect(assessmentAgeText({ ...assessed, date_of_birth: '2000-10-16' })).toBe('26 tahun');
    expect(assessmentAgeText({ ...assessed, date_of_birth: '2000-10-15' })).toBe('26 tahun');
    expect(assessmentAgeText({ date_of_birth: '2000-02-29', completed_at: '2026-02-28T02:00:00.000Z' })).toBe('25 tahun');
    expect(assessmentAgeText({ date_of_birth: '2000-02-29', completed_at: '2026-03-01T02:00:00.000Z' })).toBe('26 tahun');
    expect(assessmentAgeText({ date_of_birth: '1999-02-28', completed_at: '2026-02-28T02:00:00.000Z' })).toBe('27 tahun');
    expect(assessmentAgeText({ ...assessed, date_of_birth: null })).toBe('-');
    expect(assessmentAgeText({ date_of_birth: '2000-01-01' })).toBe('-');
    expect(assessmentAgeText({ date_of_birth: '2026-12-20', completed_at: '2026-10-16T01:42:00.000Z' })).toBe('-');
  });
});
