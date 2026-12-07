import { isScreeningTestCode, screeningWebModel, type ScreeningTestCode } from '@/lib/scoring/screening';
import { consultWhatsAppLabel } from '@/lib/site-config';

const BAT_TEXT: Record<string, string> = {
  rendah:
    'Hasil BAT-23 berada pada kategori Rendah. Kelelahan kerja pada saat asesmen masih ringan. Pola ini tetap perlu dijaga agar beban kerja tidak menumpuk.',
  rata_rata:
    'Hasil BAT-23 berada pada kategori Rata-rata. Kelelahan kerja tampak pada taraf yang umum untuk ritme kerja sehari-hari. Temuan ini sebaiknya dipantau bersama kondisi kerja peserta.',
  tinggi:
    'Hasil BAT-23 berada pada kategori Tinggi. Kelelahan kerja cukup menonjol pada saat asesmen. Temuan ini sebaiknya ditindaklanjuti melalui asesmen lanjutan.',
  sangat_tinggi:
    'Hasil BAT-23 berada pada kategori Sangat tinggi. Kelelahan kerja tampak sangat berat pada saat asesmen. Temuan ini perlu mendapat perhatian profesional.',
};

const DASS_TEXT: Record<string, string> = {
  normal:
    'Hasil DASS-42 berada pada kategori Normal. Keluhan depresi, kecemasan, dan stres pada seminggu terakhir secara keseluruhan masih ringan. Skor tiap aspek tetap dibaca bersama, bukan sebagai diagnosis.',
  ringan:
    'Hasil DASS-42 berada pada kategori Ringan. Ada keluhan suasana hati, rasa cemas, atau ketegangan yang mulai terasa. Tarafnya masih ringan dan perlu dipantau.',
  sedang:
    'Hasil DASS-42 berada pada kategori Sedang. Keluhan depresi, kecemasan, atau stres cukup terasa pada seminggu terakhir. Temuan ini sebaiknya dibahas lebih lanjut.',
  parah:
    'Hasil DASS-42 berada pada kategori Parah. Keluhan pada seminggu terakhir cukup berat. Sebaiknya hasil ini dibicarakan bersama tenaga ahli.',
  sangat_parah:
    'Hasil DASS-42 berada pada kategori Sangat parah. Keluhan depresi, kecemasan, atau stres tampak sangat berat. Temuan ini perlu mendapat perhatian profesional.',
};

const HAMA_TEXT: Record<string, string> = {
  ringan:
    'Hasil HAM-A berada pada kategori Ringan. Skor klinisi menunjukkan kecemasan yang masih terbatas pada saat asesmen. Pola mental dan somatik dicatat sebagai gambaran, bukan diagnosis.',
  ringan_sedang:
    'Hasil HAM-A berada pada kategori Ringan hingga sedang. Kecemasan sudah tampak pada beberapa aspek. Temuan ini perlu dipantau lebih lanjut.',
  sedang_parah:
    'Hasil HAM-A berada pada kategori Sedang hingga parah. Kecemasan cukup menonjol, baik pada pola mental maupun keluhan tubuh. Sebaiknya hasil ini dibahas bersama tenaga ahli.',
  parah:
    'Hasil HAM-A berada pada kategori Parah. Skor klinisi menunjukkan kecemasan yang berat pada saat asesmen. Temuan ini perlu mendapat perhatian profesional.',
};

const SRQ_TEXT: Record<string, string> = {
  sehat_mental:
    'Hasil SRQ-20 berada pada kategori Sehat Mental. Jumlah keluhan dalam 30 hari terakhir masih berada di bawah batas perhatian. Butir yang dijawab Ya tetap dicatat sebagai bahan asesmen.',
  kurang_sehat_mental:
    'Hasil SRQ-20 berada pada kategori Kurang Sehat Mental. Keluhan yang dijawab Ya cukup banyak dalam 30 hari terakhir. Peserta perlu rujukan untuk asesmen lanjutan.',
};

export const SRQ_CRITICAL_SUPPORT_SENTENCE =
  'Karena butir tentang pemikiran untuk mengakhiri hidup dijawab Ya, peserta sebaiknya segera mendapat pendampingan profesional.';

export const SCREENING_CONSULT_CTA =
  'Untuk membahas hasil asesmen ini lebih lanjut, silakan berkonsultasi dengan tenaga ahli dari theaim.id.';

const TEMPLATES: Record<ScreeningTestCode, Record<string, string>> = {
  bat23: BAT_TEXT,
  dass42: DASS_TEXT,
  hama: HAMA_TEXT,
  srq20: SRQ_TEXT,
};

export interface ScreeningRecommendationModel {
  paragraphs: { code: ScreeningTestCode; title: string; text: string }[];
  criticalNote: string | null;
  cta: string;
  whatsappLabel: string;
}

export function buildScreeningRecommendation(
  results: { test_code?: string | null; scoring_data?: unknown }[] | null | undefined
): ScreeningRecommendationModel | null {
  const paragraphs: ScreeningRecommendationModel['paragraphs'] = [];
  let critical = false;

  for (const result of results || []) {
    if (!isScreeningTestCode(result?.test_code)) continue;
    const model = screeningWebModel(result.test_code, result.scoring_data);
    if (!model) continue;
    const data = result.scoring_data && typeof result.scoring_data === 'object' ? (result.scoring_data as { category?: unknown; critical_self_harm?: unknown }) : {};
    const category = String(data.category || '');
    const text = TEMPLATES[model.code][category];
    if (!text) continue;
    paragraphs.push({ code: model.code, title: model.title, text });
    if (model.critical || data.critical_self_harm === true) critical = true;
  }

  if (paragraphs.length === 0) return null;
  return {
    paragraphs,
    criticalNote: critical ? SRQ_CRITICAL_SUPPORT_SENTENCE : null,
    cta: SCREENING_CONSULT_CTA,
    whatsappLabel: consultWhatsAppLabel(),
  };
}
