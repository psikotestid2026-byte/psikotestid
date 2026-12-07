/**
 * Screening instruments: BAT-23, DASS-42, HAM-A, and SRQ-20.
 * Item text is the administration copy and must stay verbatim.
 * Scores are screening severity bands, not a clinical diagnosis.
 */

export const SCREENING_TEST_CODES = ['bat23', 'dass42', 'hama', 'srq20'] as const;
export type ScreeningTestCode = (typeof SCREENING_TEST_CODES)[number];

export const SCREENING_DISCLAIMER =
  'Hasil ini merupakan alat skrining tingkat keparahan gejala, bukan diagnosis klinis.';

export const SRQ_REFERRAL_NOTE =
  'Kategori Kurang Sehat Mental menunjukkan perlunya rujukan ke profesional untuk asesmen lanjutan.';

export const CLINICIAN_PENDING_STATUS = 'Menunggu penilaian psikolog';

export const SRQ_CRITICAL_ITEM_NUMBER = 17;
export const SRQ_CRITICAL_FLAG = 'critical_self_harm';

export function isScreeningTestCode(code: string | null | undefined): code is ScreeningTestCode {
  return (SCREENING_TEST_CODES as readonly string[]).includes(String(code || '').trim().toLowerCase());
}

export function isClinicianAdministered(test: {
  code?: string | null;
  administration_mode?: string | null;
} | null | undefined): boolean {
  const mode = String(test?.administration_mode || '').trim().toLowerCase();
  if (mode === 'clinician') return true;
  return String(test?.code || '').trim().toLowerCase() === 'hama';
}

export interface ScaleItem {
  number: number;
  text: string;
  aspect: string;
}

export interface ScoreBand {
  max: number;
  key: string;
  label: string;
}

export interface IncompleteScore {
  completed: false;
  missing: number[];
  error: string;
}

const INCOMPLETE_ERROR = 'Lengkapi semua butir sebelum mengirim jawaban.';

function incomplete(missing: number[]): IncompleteScore {
  return { completed: false, missing, error: INCOMPLETE_ERROR };
}

export function isIncompleteScore(value: unknown): value is IncompleteScore {
  return Boolean(
    value &&
      typeof value === 'object' &&
      (value as { completed?: unknown }).completed === false &&
      Array.isArray((value as { missing?: unknown }).missing)
  );
}

function readSlots(answers: unknown, count: number): unknown[] {
  const slots: unknown[] = Array.from({ length: count }, () => undefined);
  if (!answers || typeof answers !== 'object') return slots;
  for (const [key, value] of Object.entries(answers as Record<string, unknown>)) {
    const index = Number(key);
    if (!Number.isInteger(index) || index < 0 || index >= count) continue;
    slots[index] = value;
  }
  return slots;
}

function parseLabeled(value: unknown, labels: Record<string, number>, min: number, max: number): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max) return value;
  if (typeof value === 'boolean' || value == null) return null;
  const text = String(value).trim().toLowerCase();
  if (!text) return null;
  if (Object.prototype.hasOwnProperty.call(labels, text)) return labels[text];
  if (/^-?\d+$/.test(text)) {
    const numeric = Number(text);
    if (numeric >= min && numeric <= max) return numeric;
  }
  return null;
}

function bandFor(score: number, bands: readonly ScoreBand[]): ScoreBand {
  for (const band of bands) {
    if (score <= band.max + 1e-9) return band;
  }
  return bands[bands.length - 1];
}

export function formatIdDecimal(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '-';
  return value.toFixed(digits).replace('.', ',');
}

export const BAT23_OPTIONS = ['Tidak pernah', 'Jarang', 'Kadang-kadang', 'Sering', 'Selalu'] as const;
export const BAT23_INSTRUCTION =
  'Pernyataan di bawah ini berkaitan dengan pengalaman Anda dalam pekerjaan dan perasaan Anda tentangnya. Tunjukkan seberapa sering Anda mengalami setiap pernyataan dengan mencentang jawaban yang paling tepat.';

const BAT_LABELS: Record<string, number> = {
  'tidak pernah': 1,
  jarang: 2,
  'kadang-kadang': 3,
  sering: 4,
  selalu: 5,
};

export const BAT23_ASPECTS = {
  exhaustion: {
    label: 'Exhaustion',
    description:
      'Kondisi fisik atau mental akibat kelelahan ekstrem: kelelahan fisik tinggi, kelesuan, kehabisan energi secara umum.',
  },
  mental_distance: {
    label: 'Mental Distance',
    description:
      'Merasa terputus/terisolasi secara mental dari situasi atau orang di sekitar; tidak terhubung emosional atau tidak terlibat dengan lingkungan kerja.',
  },
  cognitive_impairment: {
    label: 'Cognitive Impairment',
    description:
      'Penurunan fungsi kognitif: berpikir, memori, pengambilan keputusan, pemecahan masalah, kemampuan belajar.',
  },
  emotional_impairment: {
    label: 'Emotional Impairment',
    description:
      'Kesulitan mengatur, mengidentifikasi, atau mengekspresikan emosi secara sehat; berdampak ke relasi interpersonal dan kinerja.',
  },
} as const;

export type BatAspect = keyof typeof BAT23_ASPECTS;

export const BAT23_BANDS: Record<'total' | BatAspect, readonly ScoreBand[]> = {
  total: [
    { max: 1.6, key: 'rendah', label: 'Rendah' },
    { max: 2.4, key: 'rata_rata', label: 'Rata-rata' },
    { max: 3.29, key: 'tinggi', label: 'Tinggi' },
    { max: 5, key: 'sangat_tinggi', label: 'Sangat tinggi' },
  ],
  exhaustion: [
    { max: 1.75, key: 'rendah', label: 'Rendah' },
    { max: 2.7, key: 'rata_rata', label: 'Rata-rata' },
    { max: 3.74, key: 'tinggi', label: 'Tinggi' },
    { max: 5, key: 'sangat_tinggi', label: 'Sangat tinggi' },
  ],
  mental_distance: [
    { max: 1.2, key: 'rendah', label: 'Rendah' },
    { max: 2.4, key: 'rata_rata', label: 'Rata-rata' },
    { max: 3.59, key: 'tinggi', label: 'Tinggi' },
    { max: 5, key: 'sangat_tinggi', label: 'Sangat tinggi' },
  ],
  cognitive_impairment: [
    { max: 1.8, key: 'rendah', label: 'Rendah' },
    { max: 2.59, key: 'rata_rata', label: 'Rata-rata' },
    { max: 3.39, key: 'tinggi', label: 'Tinggi' },
    { max: 5, key: 'sangat_tinggi', label: 'Sangat tinggi' },
  ],
  emotional_impairment: [
    { max: 1.2, key: 'rendah', label: 'Rendah' },
    { max: 2.19, key: 'rata_rata', label: 'Rata-rata' },
    { max: 3.19, key: 'tinggi', label: 'Tinggi' },
    { max: 5, key: 'sangat_tinggi', label: 'Sangat tinggi' },
  ],
};

export function categorizeBat(dimension: 'total' | BatAspect, score: number): ScoreBand {
  return bandFor(score, BAT23_BANDS[dimension]);
}

const BAT_ROWS: [string, BatAspect][] = [
  ['Di tempat kerja, saya merasa lelah secara mental', 'exhaustion'],
  ['Setelah seharian bekerja, saya merasa sulit untuk memulihkan energi saya', 'exhaustion'],
  ['Ketika saya bekerja di tempat kerja, saya cepat lelah', 'exhaustion'],
  ['Di akhir hari kerja, saya merasa lelah secara mental dan energi saya terkuras', 'exhaustion'],
  ['Semua yang saya lakukan di tempat kerja membutuhkan banyak usaha', 'exhaustion'],
  ['Saya ingin aktif di tempat kerja, tetapi entah bagaimana saya tidak dapat mengaturnya', 'exhaustion'],
  ['Ketika saya bangun di pagi hari, saya kekurangan energi untuk memulai hari baru menuju tempat kerja', 'exhaustion'],
  ['Di tempat kerja, saya merasa lelah secara fisik', 'exhaustion'],
  ['Saya merasa ragu tentang arti pekerjaan saya bagi orang lain', 'mental_distance'],
  ['Saya merasa acuh tak acuh tentang pekerjaan saya', 'mental_distance'],
  ['Di tempat kerja, saya tidak terlalu memikirkan apa yang saya lakukan dan saya melakukannya secara otomatis', 'mental_distance'],
  ['Saya merasakan keengganan yang kuat terhadap pekerjaan saya', 'mental_distance'],
  ['Saya berjuang untuk menemukan antusiasme pada pekerjaan saya', 'mental_distance'],
  ['Saya pelupa dan mudah terganggu di tempat kerja', 'cognitive_impairment'],
  ['Di tempat kerja, saya kesulitan untuk tetap fokus', 'cognitive_impairment'],
  ['Ketika saya bekerja, saya kesulitan berkonsentrasi', 'cognitive_impairment'],
  ['Saya membuat kesalahan dalam pekerjaan saya karena pikiran saya melayang pada hal-hal lain', 'cognitive_impairment'],
  ['Di tempat kerja, saya kesulitan untuk berpikir jernih', 'cognitive_impairment'],
  ['Di tempat kerja, saya mungkin bereaksi berlebihan secara tidak sengaja', 'emotional_impairment'],
  ['Saya merasa aneh dengan cara saya bereaksi secara emosional di tempat kerja', 'emotional_impairment'],
  ['Di tempat kerja, saya merasa tidak mampu mengendalikan emosi', 'emotional_impairment'],
  ['Selama bekerja, saya menjadi mudah tersinggung ketika segala sesuatunya tidak berjalan sesuai dengan keinginan', 'emotional_impairment'],
  ['Saya sering merasa kesal atau sedih di tempat kerja tanpa tahu alasannya', 'emotional_impairment'],
];

export const BAT23_ITEMS: ScaleItem[] = BAT_ROWS.map(([text, aspect], index) => ({
  number: index + 1,
  text,
  aspect,
}));

export interface AspectScore {
  key: string;
  label: string;
  description?: string;
  score: number;
  score_display: string;
  category?: string;
  category_label?: string;
  item_count: number;
}

export interface BatScore {
  completed: true;
  instrument: 'bat23';
  total: number;
  total_display: string;
  category: string;
  category_label: string;
  aspects: Record<BatAspect, AspectScore>;
  disclaimer: string;
}

export function calculateBat23Score(answers: unknown): BatScore | IncompleteScore {
  const slots = readSlots(answers, BAT23_ITEMS.length);
  const points: number[] = [];
  const missing: number[] = [];
  slots.forEach((value, index) => {
    const parsed = parseLabeled(value, BAT_LABELS, 1, 5);
    if (parsed == null) missing.push(index + 1);
    else points.push(parsed);
  });
  if (missing.length > 0) return incomplete(missing);

  const aspectSums: Record<BatAspect, { sum: number; count: number }> = {
    exhaustion: { sum: 0, count: 0 },
    mental_distance: { sum: 0, count: 0 },
    cognitive_impairment: { sum: 0, count: 0 },
    emotional_impairment: { sum: 0, count: 0 },
  };
  BAT23_ITEMS.forEach((item, index) => {
    const bucket = aspectSums[item.aspect as BatAspect];
    bucket.sum += points[index];
    bucket.count += 1;
  });

  const aspects = {} as Record<BatAspect, AspectScore>;
  (Object.keys(BAT23_ASPECTS) as BatAspect[]).forEach((key) => {
    const mean = aspectSums[key].sum / aspectSums[key].count;
    const category = categorizeBat(key, mean);
    aspects[key] = {
      key,
      label: BAT23_ASPECTS[key].label,
      description: BAT23_ASPECTS[key].description,
      score: mean,
      score_display: formatIdDecimal(mean),
      category: category.key,
      category_label: category.label,
      item_count: aspectSums[key].count,
    };
  });

  const total = points.reduce((sum, value) => sum + value, 0) / points.length;
  const totalBand = categorizeBat('total', total);
  return {
    completed: true,
    instrument: 'bat23',
    total,
    total_display: formatIdDecimal(total),
    category: totalBand.key,
    category_label: totalBand.label,
    aspects,
    disclaimer: SCREENING_DISCLAIMER,
  };
}

export const DASS42_OPTIONS = ['Tidak pernah', 'Kadang-kadang', 'Cukup sering', 'Sangat sering'] as const;
export const DASS42_INSTRUCTION =
  'Silakan baca setiap pernyataan dan tuliskan pilihan yang menunjukkan seberapa sering pernyataan tersebut Anda alami selama seminggu terakhir.';

const DASS_LABELS: Record<string, number> = {
  'tidak pernah': 0,
  'kadang-kadang': 1,
  'cukup sering': 2,
  'sangat sering': 3,
};

export const DASS42_ASPECTS = {
  depression: {
    label: 'Depresi',
    description:
      'Suasana hati, perasaan sedih/tertekan, kehilangan minat dan motivasi, perasaan tidak berharga, putus asa, kesulitan merasakan emosi positif.',
  },
  anxiety: {
    label: 'Kecemasan',
    description:
      'Kekhawatiran, rasa takut/panik, kegelisahan, gejala fisik (mulut kering, sesak napas, pusing, berkeringat, jantung berdebar, gemetar, kesulitan menelan).',
  },
  stress: {
    label: 'Stres',
    description:
      'Ketegangan, kesulitan bersantai/menenangkan diri, mudah kesal dan tersinggung, reaksi berlebihan, ketidaksabaran, gelisah, sulit menoleransi gangguan.',
  },
} as const;

export type DassAspect = keyof typeof DASS42_ASPECTS;

export const DASS42_BANDS: Record<'total' | DassAspect, readonly ScoreBand[]> = {
  depression: [
    { max: 9, key: 'normal', label: 'Normal' },
    { max: 13, key: 'ringan', label: 'Ringan' },
    { max: 20, key: 'sedang', label: 'Sedang' },
    { max: 27, key: 'parah', label: 'Parah' },
    { max: 42, key: 'sangat_parah', label: 'Sangat parah' },
  ],
  anxiety: [
    { max: 7, key: 'normal', label: 'Normal' },
    { max: 9, key: 'ringan', label: 'Ringan' },
    { max: 14, key: 'sedang', label: 'Sedang' },
    { max: 19, key: 'parah', label: 'Parah' },
    { max: 42, key: 'sangat_parah', label: 'Sangat parah' },
  ],
  stress: [
    { max: 14, key: 'normal', label: 'Normal' },
    { max: 18, key: 'ringan', label: 'Ringan' },
    { max: 25, key: 'sedang', label: 'Sedang' },
    { max: 33, key: 'parah', label: 'Parah' },
    { max: 42, key: 'sangat_parah', label: 'Sangat parah' },
  ],
  total: [
    { max: 32, key: 'normal', label: 'Normal' },
    { max: 39, key: 'ringan', label: 'Ringan' },
    { max: 49, key: 'sedang', label: 'Sedang' },
    { max: 57, key: 'parah', label: 'Parah' },
    { max: 126, key: 'sangat_parah', label: 'Sangat parah' },
  ],
};

export function categorizeDass(dimension: 'total' | DassAspect, score: number): ScoreBand {
  return bandFor(score, DASS42_BANDS[dimension]);
}

const DASS_ROWS: [string, DassAspect][] = [
  ['Saya mendapati diri saya mudah kesal karena hal-hal yang sepele.', 'stress'],
  ['Saya menyadari mulut saya terasa kering.', 'anxiety'],
  ['Saya merasa tidak bisa merasakan perasaan positif sama sekali.', 'depression'],
  ['Saya mengalami kesulitan bernapas (misalnya, napas terlalu cepat, sesak napas tanpa aktivitas fisik).', 'anxiety'],
  ['Saya merasa sulit untuk memulai sesuatu.', 'depression'],
  ['Saya cenderung bereaksi berlebihan terhadap situasi.', 'stress'],
  ['Saya merasakan tubuh gemetar (misalnya, hingga membuat kaki terasa lemas seperti akan ambruk).', 'anxiety'],
  ['Saya merasa sulit untuk bersantai.', 'stress'],
  ['Saya mendapati diri saya berada dalam situasi yang membuat saya sangat cemas hingga merasa lega saat situasi itu berakhir.', 'anxiety'],
  ['Saya merasa tidak memiliki sesuatu yang bisa dinantikan.', 'depression'],
  ['Saya merasa mudah tersinggung.', 'stress'],
  ['Saya merasa menggunakan banyak energi karena gugup.', 'stress'],
  ['Saya merasa sedih dan tertekan.', 'depression'],
  ['Saya merasa tidak sabar ketika mengalami keterlambatan dalam bentuk apa pun (misalnya, menunggu lift, lampu lalu lintas, atau saat ditahan menunggu).', 'stress'],
  ['Saya merasa pusing atau hampir pingsan.', 'anxiety'],
  ['Saya merasa kehilangan minat terhadap hampir semua hal.', 'depression'],
  ['Saya merasa tidak berharga sebagai seorang individu.', 'depression'],
  ['Saya merasa lebih sensitif daripada biasanya.', 'stress'],
  ['Saya berkeringat berlebihan (misalnya, tangan berkeringat) meskipun tidak berada dalam suhu tinggi atau melakukan aktivitas fisik.', 'anxiety'],
  ['Saya merasa takut tanpa alasan yang jelas.', 'anxiety'],
  ['Saya merasa hidup ini tidak berharga.', 'depression'],
  ['Saya merasa sulit untuk menenangkan diri.', 'stress'],
  ['Saya mengalami kesulitan menelan.', 'anxiety'],
  ['Saya tidak bisa merasakan kesenangan dalam hal-hal yang saya lakukan.', 'depression'],
  ['Saya menyadari detak jantung saya tanpa melakukan aktivitas fisik (misalnya, merasa jantung berdetak lebih cepat atau seperti berhenti sejenak).', 'anxiety'],
  ['Saya merasa sedih dan murung.', 'depression'],
  ['Saya merasa sangat mudah marah.', 'stress'],
  ['Saya merasa hampir panik.', 'anxiety'],
  ['Saya merasa sulit untuk menenangkan diri setelah sesuatu membuat saya kesal.', 'stress'],
  ['Saya takut tidak bisa menangani tugas kecil yang tidak biasa bagi saya.', 'anxiety'],
  ['Saya merasa tidak bisa bersemangat terhadap apa pun.', 'depression'],
  ['Saya merasa sulit menoleransi gangguan saat sedang melakukan sesuatu.', 'stress'],
  ['Saya merasa dalam keadaan tegang.', 'stress'],
  ['Saya merasa diri saya tidak berharga.', 'depression'],
  ['Saya tidak tahan dengan hal-hal yang menghambat pekerjaan saya.', 'stress'],
  ['Saya merasa sangat ketakutan.', 'anxiety'],
  ['Saya tidak melihat harapan apa pun di masa depan.', 'depression'],
  ['Saya merasa hidup ini tidak memiliki makna.', 'depression'],
  ['Saya merasa gelisah.', 'stress'],
  ['Saya khawatir akan berada dalam situasi di mana saya bisa panik dan mempermalukan diri sendiri.', 'anxiety'],
  ['Saya mengalami gemetar (misalnya, di tangan).', 'anxiety'],
  ['Saya merasa sulit untuk memulai sesuatu atau mengambil inisiatif.', 'depression'],
];

export const DASS42_ITEMS: ScaleItem[] = DASS_ROWS.map(([text, aspect], index) => ({
  number: index + 1,
  text,
  aspect,
}));

export interface DassScore {
  completed: true;
  instrument: 'dass42';
  total: number;
  total_display: string;
  category: string;
  category_label: string;
  aspects: Record<DassAspect, AspectScore>;
  disclaimer: string;
}

export function calculateDass42Score(answers: unknown): DassScore | IncompleteScore {
  const slots = readSlots(answers, DASS42_ITEMS.length);
  const points: number[] = [];
  const missing: number[] = [];
  slots.forEach((value, index) => {
    const parsed = parseLabeled(value, DASS_LABELS, 0, 3);
    if (parsed == null) missing.push(index + 1);
    else points.push(parsed);
  });
  if (missing.length > 0) return incomplete(missing);

  const aspectSums: Record<DassAspect, { sum: number; count: number }> = {
    depression: { sum: 0, count: 0 },
    anxiety: { sum: 0, count: 0 },
    stress: { sum: 0, count: 0 },
  };
  DASS42_ITEMS.forEach((item, index) => {
    const bucket = aspectSums[item.aspect as DassAspect];
    bucket.sum += points[index];
    bucket.count += 1;
  });

  const aspects = {} as Record<DassAspect, AspectScore>;
  (Object.keys(DASS42_ASPECTS) as DassAspect[]).forEach((key) => {
    const sum = aspectSums[key].sum;
    const category = categorizeDass(key, sum);
    aspects[key] = {
      key,
      label: DASS42_ASPECTS[key].label,
      description: DASS42_ASPECTS[key].description,
      score: sum,
      score_display: String(sum),
      category: category.key,
      category_label: category.label,
      item_count: aspectSums[key].count,
    };
  });

  const total = points.reduce((sum, value) => sum + value, 0);
  const totalBand = categorizeDass('total', total);
  return {
    completed: true,
    instrument: 'dass42',
    total,
    total_display: String(total),
    category: totalBand.key,
    category_label: totalBand.label,
    aspects,
    disclaimer: SCREENING_DISCLAIMER,
  };
}

export const HAMA_OPTIONS = [
  { value: 0, label: 'Tidak ada' },
  { value: 1, label: 'Ringan' },
  { value: 2, label: 'Sedang' },
  { value: 3, label: 'Berat' },
  { value: 4, label: 'Sangat Berat' },
] as const;

export const HAMA_INSTRUCTION =
  'Terdapat empat belas frasa yang menggambarkan kondisi maupun perasaan tertentu yang dialami seseorang. Berikan nilai 0–4 berdasarkan sejauh mana Anda/pasien mengalami kondisi dan perasaan tersebut.';

export const HAMA_FORM_LABEL = 'Skor klinisi';

export const HAMA_BANDS: readonly ScoreBand[] = [
  { max: 17, key: 'ringan', label: 'Ringan (<30%)' },
  { max: 24, key: 'ringan_sedang', label: 'Ringan hingga sedang (31%-43%)' },
  { max: 30, key: 'sedang_parah', label: 'Sedang hingga parah (44%-54%)' },
  { max: 56, key: 'parah', label: 'Parah (55%-100%)' },
];

export function categorizeHama(total: number): ScoreBand {
  return bandFor(total, HAMA_BANDS);
}

const HAMA_ROWS: [string, 'MA' | 'SA'][] = [
  ['Perasaan cemas: Mudah takut, memiliki antisipasi yang buruk, memiliki antisipasi yang penuh ketakutan, dan mudah tersinggung.', 'MA'],
  ['Ketegangan: Merasa tegang, mudah lelah, mudah terkejut, sering menangis, gemetar, merasa gelisah, dan sulit untuk merasa rileks.', 'MA'],
  ['Ketakutan: Takut terhadap gelap, orang asing, ditinggal sendiri, hewan-hewan, lalu lintas, keramaian.', 'MA'],
  ['Insomnia: Sulit tidur, terbangun di malam hari, tidur tidak nyenyak, merasa lelah saat bangun, sering mengalami mimpi buruk, dan mengalami serangan panik saat tidur.', 'MA'],
  ['Intelektual: Sulit berkonsentrasi, memiliki ingatan buruk.', 'MA'],
  ['Perasaan depresi: Tidak tertarik dengan apapun, tidak menikmati aktivitas yang biasa disukai, depresi, bangun tidur terlalu awal, suasana hati berubah-ubah.', 'MA'],
  ['Somatik (otot): Merasakan nyeri dan sakit, kejang, tubuh kaku, otot bergerak secara tidak sengaja, gigi menggigil, suara tidak stabil, serta peningkatan tegangan otot.', 'SA'],
  ['Somatik (sensori): Sensasi berdengung di telinga atau kepala, penglihatan kabur, sensasi panas dan dingin, perasaan lemah, sensasi tertusuk.', 'SA'],
  ['Gejala kardiovaskular: Jantung berdetak lebih cepat, lebih kuat, atau di luar kewajaran, nyeri dada, denyut pada pembuluh darah, sensasi ingin pingsan, mengalami masalah irama jantung.', 'SA'],
  ['Gejala pernapasan: Penyempitan atau tekanan di dada, rasa sulit bernafas, sering mengambil nafas dalam-dalam.', 'SA'],
  ['Gejala gastrointestinal: Sulit menelan, nyeri perut, sensasi terbakar di perut, perut terasa penuh, merasa mual, muntah, perut berbunyi, perut kembung, berat badan turun, susah buang air besar.', 'SA'],
  ['Gejala genitourinary: Sering buang air kecil, terburu-buru buang air kecil, amenorea, menometroragia, perkembangan frigiditas, ejakulasi yang terlalu cepat pada pria, hilangnya hasrat seksual, sulit melakukan ereksi.', 'SA'],
  ['Gejala otonom: Mulut kering, wajah merah, pucat, sering berkeringat, merasa pusing, kepala tegang, rambut berdiri.', 'SA'],
  ['Perilaku saat wawancara: Berjalan kesana kemari dengan gelisah, tangan tremor, kening berkerut, wajah tegang dan pucat, menelan dengan cepat, sering menghela nafas atau bernafas cepat ketika menghadapi wawancara.', 'MA'],
];

export const HAMA_ITEMS: ScaleItem[] = HAMA_ROWS.map(([text, aspect], index) => ({
  number: index + 1,
  text,
  aspect,
}));

export interface HamaScore {
  completed: true;
  instrument: 'hama';
  total: number;
  total_display: string;
  percentage: number;
  percentage_display: string;
  category: string;
  category_label: string;
  aspects: {
    MA: AspectScore;
    SA: AspectScore;
  };
  scored_by: 'clinician';
  disclaimer: string;
}

export function calculateHamaScore(answers: unknown): HamaScore | IncompleteScore {
  const slots = readSlots(answers, HAMA_ITEMS.length);
  const points: number[] = [];
  const missing: number[] = [];
  slots.forEach((value, index) => {
    const parsed = parseLabeled(value, {}, 0, 4);
    if (parsed == null) missing.push(index + 1);
    else points.push(parsed);
  });
  if (missing.length > 0) return incomplete(missing);

  const sums = { MA: 0, SA: 0, MACount: 0, SACount: 0 };
  HAMA_ITEMS.forEach((item, index) => {
    if (item.aspect === 'MA') {
      sums.MA += points[index];
      sums.MACount += 1;
    } else {
      sums.SA += points[index];
      sums.SACount += 1;
    }
  });
  const total = points.reduce((sum, value) => sum + value, 0);
  const percentage = (total / 56) * 100;
  const category = categorizeHama(total);
  const aspect = (key: 'MA' | 'SA', score: number, count: number, description: string): AspectScore => ({
    key,
    label: key === 'MA' ? 'Mental Anxiety (MA)' : 'Somatic Anxiety (SA)',
    description,
    score,
    score_display: String(score),
    item_count: count,
  });

  return {
    completed: true,
    instrument: 'hama',
    total,
    total_display: String(total),
    percentage,
    percentage_display: formatIdDecimal(percentage),
    category: category.key,
    category_label: category.label,
    aspects: {
      MA: aspect(
        'MA',
        sums.MA,
        sums.MACount,
        'Kondisi kegelisahan/kecemasan yang terjadi di pikiran atau mental seseorang (butir 1-6, 14). Norma tidak diterapkan; skor dipakai untuk melihat pola.'
      ),
      SA: aspect(
        'SA',
        sums.SA,
        sums.SACount,
        'Gejala fisik yang muncul sebagai respons terhadap kecemasan atau stres (butir 7-13). Norma tidak diterapkan; skor dipakai untuk melihat pola.'
      ),
    },
    scored_by: 'clinician',
    disclaimer: SCREENING_DISCLAIMER,
  };
}

export const SRQ20_OPTIONS = ['YA', 'TIDAK'] as const;
export const SRQ20_INSTRUCTION =
  'Berikut adalah beberapa pertanyaan yang terkait dengan kondisi sakit dan masalah kesehatan tertentu yang mungkin mempengaruhi Anda dalam 30 hari terakhir. Jika Anda mengalami kondisi tersebut, tandai opsi "YA". Namun, jika Anda tidak mengalami kondisi tersebut, tandai opsi "TIDAK".';

const SRQ_YES: Record<string, number> = { ya: 1, yes: 1 };
const SRQ_NO: Record<string, number> = { tidak: 0, no: 0 };

export function isSrqAffirmative(value: unknown): boolean {
  return parseLabeled(value, SRQ_YES, 1, 1) === 1;
}

export function isSrqCriticalSelection(questionIndex: number, value: unknown): boolean {
  return questionIndex === SRQ_CRITICAL_ITEM_NUMBER - 1 && isSrqAffirmative(value);
}

const SRQ_ROWS = [
  'Apakah Anda sering sakit kepala?',
  'Apakah nafsu makan Anda menurun?',
  'Apakah Anda tidak bisa tidur nyenyak?',
  'Apakah Anda mudah merasa takut?',
  'Apakah tangan Anda gemetar?',
  'Apakah Anda merasa cemas, tegang, atau khawatir?',
  'Apakah pencernaan Anda buruk?',
  'Apakah Anda mengalami kesulitan untuk berpikir jernih?',
  'Apakah Anda merasa tidak bahagia?',
  'Apakah Anda lebih sering menangis dari biasanya?',
  'Apakah Anda sulit menikmati kegiatan sehari-hari?',
  'Apakah Anda merasa kesulitan untuk mengambil keputusan?',
  'Apakah hasil kerja sehari-hari Anda memburuk?',
  'Apakah Anda merasa tidak bisa melakukan hal yang bermanfaat dalam hidup?',
  'Apakah Anda kehilangan minat untuk melakukan berbagai macam hal?',
  'Apakah Anda merasa sebagai orang yang tidak berharga?',
  'Apakah Anda memiliki pemikiran untuk mengakhiri hidup?',
  'Apakah Anda merasa lelah sepanjang waktu?',
  'Apakah Anda merasakan perasaan tidak nyaman di perut?',
  'Apakah Anda mudah merasa lelah?',
];

export const SRQ20_ITEMS: ScaleItem[] = SRQ_ROWS.map((text, index) => ({
  number: index + 1,
  text,
  aspect: index + 1 === SRQ_CRITICAL_ITEM_NUMBER ? SRQ_CRITICAL_FLAG : 'item',
}));

export const SRQ20_BANDS: readonly ScoreBand[] = [
  { max: 6, key: 'sehat_mental', label: 'Sehat Mental' },
  { max: 20, key: 'kurang_sehat_mental', label: 'Kurang Sehat Mental' },
];

/**
 * Symptom areas for pattern reading only. The official SRQ-20 result stays the
 * 0-20 total (Sehat Mental 0-6, Kurang Sehat Mental 7-20).
 *
 * Item mapping is the four-factor solution in Iacoponi E, Mari JJ. Reliability
 * and factor structure of the Portuguese version of Self-Reporting
 * Questionnaire. Int J Soc Psychiatry. 1989;35(3):213-222, as itemized by
 * Do et al., Int J Womens Health. 2023;15:599-609 (PMC10112468):
 * Decreased energy 8, 11, 12, 13, 18, 20; somatic symptoms 1, 2, 7, 19;
 * depressive mood 6, 9, 10; depressive thoughts 14, 15, 16, 17.
 * That solution has no separate anxiety factor (item 6 sits in depressive mood).
 * Items 3, 4, and 5 did not load on these four factors.
 * Beusenberg M, Orley J. A User's Guide to the Self Reporting Questionnaire
 * (SRQ). WHO; 1994 (WHO/MNH/PSF/94.8) reviews factor studies but scores only
 * the total. Later solutions, including the Vietnamese EFA in Do et al., move
 * items and are not used here.
 */
export const SRQ20_SYMPTOM_AREAS = [
  {
    key: 'depressive_mood',
    label: 'Suasana hati depresif',
    items: [6, 9, 10],
    description: 'Keluhan sedih, lebih sering menangis, atau rasa tegang dan khawatir.',
  },
  {
    key: 'somatic',
    label: 'Gejala somatik',
    items: [1, 2, 7, 19],
    description: 'Keluhan tubuh seperti sakit kepala, nafsu makan, pencernaan, atau perut tidak nyaman.',
  },
  {
    key: 'decreased_energy',
    label: 'Penurunan energi',
    items: [8, 11, 12, 13, 18, 20],
    description: 'Sulit berpikir jernih, menikmati kegiatan, mengambil keputusan, atau mudah lelah.',
  },
  {
    key: 'depressive_thoughts',
    label: 'Pikiran depresif',
    items: [14, 15, 16, 17],
    description: 'Pandangan negatif tentang peran, minat, dan harga diri, termasuk butir 17.',
  },
] as const;

/** Items left out of the Iacoponi and Mari four-factor solution. */
export const SRQ20_UNASSIGNED_ITEMS = [3, 4, 5] as const;

export const SRQ20_AREA_NOTE =
  'Pengelompokan mengikuti empat faktor Iacoponi dan Mari (1989). Butir 3, 4, dan 5 tidak masuk faktor tersebut. Kategori resmi tetap skor total. Tidak ada faktor cemas terpisah pada solusi ini.';

export interface SrqSymptomAreaScore {
  key: string;
  label: string;
  description: string;
  yes: number;
  item_count: number;
  items: number[];
}

export function scoreSrqSymptomAreas(yesItemNumbers: Iterable<number>): SrqSymptomAreaScore[] {
  const yes = new Set(yesItemNumbers);
  return SRQ20_SYMPTOM_AREAS.map((area) => ({
    key: area.key,
    label: area.label,
    description: area.description,
    yes: area.items.filter((item) => yes.has(item)).length,
    item_count: area.items.length,
    items: [...area.items],
  }));
}

export function categorizeSrq(total: number): ScoreBand {
  return bandFor(total, SRQ20_BANDS);
}

export interface SrqYesItem {
  number: number;
  text: string;
  critical: boolean;
}

export interface SrqScore {
  completed: true;
  instrument: 'srq20';
  total: number;
  total_display: string;
  category: string;
  category_label: string;
  critical_self_harm: boolean;
  critical_flag: typeof SRQ_CRITICAL_FLAG | null;
  critical_item_number: number | null;
  yes_items: SrqYesItem[];
  symptom_areas: SrqSymptomAreaScore[];
  referral_note: string | null;
  disclaimer: string;
}

function parseSrqPoint(value: unknown): 0 | 1 | null {
  const yes = parseLabeled(value, SRQ_YES, 1, 1);
  if (yes === 1) return 1;
  const no = parseLabeled(value, SRQ_NO, 0, 0);
  if (no === 0) return 0;
  return null;
}

export function calculateSrq20Score(answers: unknown): SrqScore | IncompleteScore {
  const slots = readSlots(answers, SRQ20_ITEMS.length);
  const points: Array<0 | 1> = [];
  const missing: number[] = [];
  slots.forEach((value, index) => {
    const parsed = parseSrqPoint(value);
    if (parsed == null) missing.push(index + 1);
    else points.push(parsed);
  });
  if (missing.length > 0) return incomplete(missing);

  const yesItems: SrqYesItem[] = [];
  points.forEach((point, index) => {
    if (point !== 1) return;
    yesItems.push({
      number: index + 1,
      text: SRQ20_ITEMS[index].text,
      critical: index + 1 === SRQ_CRITICAL_ITEM_NUMBER,
    });
  });
  const total = points.reduce<number>((sum, value) => sum + value, 0);
  const category = categorizeSrq(total);
  const symptomAreas = scoreSrqSymptomAreas(yesItems.map((item) => item.number));
  const critical = points[SRQ_CRITICAL_ITEM_NUMBER - 1] === 1;
  return {
    completed: true,
    instrument: 'srq20',
    total,
    total_display: String(total),
    category: category.key,
    category_label: category.label,
    critical_self_harm: critical,
    critical_flag: critical ? SRQ_CRITICAL_FLAG : null,
    critical_item_number: critical ? SRQ_CRITICAL_ITEM_NUMBER : null,
    yes_items: yesItems,
    symptom_areas: symptomAreas,
    referral_note: category.key === 'kurang_sehat_mental' ? SRQ_REFERRAL_NOTE : null,
    disclaimer: SCREENING_DISCLAIMER,
  };
}

export interface ScreeningWebModel {
  code: ScreeningTestCode;
  title: string;
  headline: string;
  rows: { label: string; value: string; note?: string }[];
  yesItems: SrqYesItem[];
  areaNote: string | null;
  critical: boolean;
  disclaimer: string;
  referral: string | null;
}

const SCREENING_TITLES: Record<ScreeningTestCode, string> = {
  bat23: 'Burnout Assessment Tool (BAT-23)',
  dass42: 'Depression Anxiety Stress Scales (DASS-42)',
  hama: 'Hamilton Anxiety Rating Scale (HAM-A)',
  srq20: 'Self-Reporting Questionnaire (SRQ-20)',
};

export function screeningWebModel(code: string | null | undefined, scoring: unknown): ScreeningWebModel | null {
  const normalized = String(code || '').trim().toLowerCase() as ScreeningTestCode;
  if (!isScreeningTestCode(normalized)) return null;
  const data = scoring && typeof scoring === 'object' ? (scoring as Record<string, unknown>) : null;
  if (!data || data.completed === false || data.category_label == null) return null;

  const rows: ScreeningWebModel['rows'] = [];
  const aspects =
    data.aspects && typeof data.aspects === 'object' ? (data.aspects as Record<string, AspectScore>) : {};
  if (normalized === 'bat23' || normalized === 'dass42') {
    for (const aspect of Object.values(aspects) as AspectScore[]) {
      if (!aspect?.label) continue;
      const category = aspect.category_label ? ` · ${aspect.category_label}` : '';
      rows.push({
        label: aspect.label,
        value: `${aspect.score_display ?? aspect.score}${category}`,
        note: aspect.description,
      });
    }
  }
  if (normalized === 'hama') {
    rows.push({ label: 'Persentase', value: `${data.percentage_display ?? formatIdDecimal(Number(data.percentage || 0))}%` });
    for (const key of ['MA', 'SA'] as const) {
      const aspect = aspects[key] as AspectScore | undefined;
      if (!aspect) continue;
      rows.push({
        label: aspect.label,
        value: `${aspect.score_display ?? aspect.score} (pola, tanpa kategori)`,
        note: aspect.description,
      });
    }
  }

  const critical = normalized === 'srq20' && data.critical_self_harm === true;
  const yesItems = normalized === 'srq20' && Array.isArray(data.yes_items) ? (data.yes_items as SrqYesItem[]) : [];
  if (normalized === 'srq20') {
    const storedAreas = Array.isArray(data.symptom_areas) ? (data.symptom_areas as SrqSymptomAreaScore[]) : null;
    const areas = storedAreas && storedAreas.length > 0 ? storedAreas : scoreSrqSymptomAreas(yesItems.map((item) => item.number));
    for (const area of areas) {
      rows.push({
        label: area.label,
        value: `${area.yes}/${area.item_count}`,
        note: area.description,
      });
    }
  }
  const scoreText = data.total_display ?? data.total ?? '-';
  return {
    code: normalized,
    title: SCREENING_TITLES[normalized],
    headline: `Skor ${scoreText} · ${data.category_label}`,
    rows,
    yesItems,
    areaNote: normalized === 'srq20' ? SRQ20_AREA_NOTE : null,
    critical,
    disclaimer: String(data.disclaimer || SCREENING_DISCLAIMER),
    referral: typeof data.referral_note === 'string' && data.referral_note ? data.referral_note : null,
  };
}

/** Copies a stored critical flag onto SRQ scoring so reports stay marked after the answer changes. */
export function applyCriticalSelfHarmFlags<T extends { participant_id?: unknown; test_code?: string | null; scoring_data?: object | null }>(
  results: T[],
  alerts: { participant_id?: unknown; flag_code?: string | null }[]
): T[] {
  const flagged = new Set(
    alerts
      .filter((alert) => String(alert.flag_code || '') === SRQ_CRITICAL_FLAG)
      .map((alert) => String(alert.participant_id))
  );
  if (flagged.size === 0) return results;
  return results.map((result) => {
    const code = String(result.test_code || '').trim().toLowerCase();
    if (code !== 'srq20' || !flagged.has(String(result.participant_id))) return result;
    const scoring: Record<string, unknown> =
      result.scoring_data && typeof result.scoring_data === 'object' ? { ...result.scoring_data } : {};
    scoring.critical_self_harm = true;
    scoring.critical_flag = SRQ_CRITICAL_FLAG;
    scoring.critical_item_number = SRQ_CRITICAL_ITEM_NUMBER;
    return { ...result, scoring_data: scoring };
  });
}

export function screeningSummaryText(code: string | null | undefined, scoring: unknown): string | null {
  const model = screeningWebModel(code, scoring);
  if (!model) return null;
  return model.critical ? `${model.headline} · FLAG KRITIS butir 17` : model.headline;
}
