/**
 * Minat SSW (Tokutei Ginou).
 * Part 1 averages two Likert items per dimension.
 * Part 2 only raises constraint flags. It does not change match percent or rank.
 * Part 3 compares three ranked fields with the cluster ranking.
 * Match percent is cluster-level: 100 - (sum of absolute gaps / 24) * 100.
 * Ties keep spreadsheet column order A to F via rank_score = percent - column / 1_000_000.
 */

export const SSW_TEST_CODE = 'ssw';
export const SSW_TEST_NAME = 'Minat SSW (Tokutei Ginou)';
export const SSW_TEST_CATEGORY = 'VOKASIONAL';
export const SSW_TEST_PRICE = 15000;
export const SSW_FORMULA_TYPE = 'ssw_cluster_match';

export const SSW_TEST_DESCRIPTION =
  'Pemetaan minat ke enam kluster bidang Specified Skilled Worker. Kecocokan dihitung pada level kluster, lalu dibandingkan dengan tiga bidang pilihan peserta.';

export const SSW_TEST_INSTRUCTIONS =
  'Tes minat ini terdiri dari tiga bagian. Bagian 1: 12 pernyataan, angka 1 sampai 5. Bagian 2: 5 pertanyaan Ya atau Tidak. Bagian 3: pilih 3 bidang pekerjaan, urut dari yang paling diminati. Jawablah sesuai kondisi Anda saat ini.';

export const SSW_PART1_INSTRUCTION =
  'Beri angka 1 sampai 5 untuk tiap pernyataan. 1 = sangat tidak setuju, 5 = sangat setuju.';
export const SSW_PART2_INSTRUCTION = 'Pilih Ya atau Tidak.';
export const SSW_PART3_INSTRUCTION =
  'Pilih 3 bidang yang paling kamu minati, urut dari yang paling diminati.';
export const SSW_PART3_HELPER =
  'Urutan ini tidak dihitung sebagai skor minat. Pada hasil, persentase kecocokan ditampilkan pada level kluster, lalu pilihan Anda dibandingkan dengan 3 kluster teratas.';

export const SSW_CLUSTER_LEVEL_NOTE =
  'Persentase kecocokan dihitung pada level kluster, bukan pada masing-masing bidang. Angka pada pilihan peserta adalah kecocokan kluster tempat bidang itu berada.';

export const SSW_CONSTRAINT_NOTE =
  'Peringatan kendala tidak mengubah persentase maupun peringkat kluster.';

export const SSW_INCOMPLETE_ERROR =
  'Lengkapi 12 pernyataan Bagian 1, 5 pertanyaan Bagian 2, dan 3 bidang yang berbeda pada Bagian 3 sebelum mengirim jawaban.';

export const SSW_DIMENSION_COUNT = 6;
export const SSW_MAX_DIMENSION_GAP = 4;
export const SSW_MATCH_DENOMINATOR = SSW_DIMENSION_COUNT * SSW_MAX_DIMENSION_GAP;
export const SSW_PART1_COUNT = 12;
export const SSW_PART2_COUNT = 5;
export const SSW_QUESTION_COUNT = 18;

const TOP_N = 3;
const NO_CONSTRAINT = 'Tidak ada';

export const SSW_DIMENSIONS = [
  { key: 'physical_outdoor', label: 'Fisik/outdoor' },
  { key: 'people_interaction', label: 'Interaksi orang' },
  { key: 'careful_repetitive', label: 'Teliti/repetitif' },
  { key: 'machine_technical', label: 'Mesin/teknis' },
  { key: 'cleanliness_hygiene', label: 'Kebersihan/higiene' },
  { key: 'shift_irregular', label: 'Shift/jam tak tetap' },
] as const;

export type SswDimensionKey = (typeof SSW_DIMENSIONS)[number]['key'];
export type SswClusterCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type SswScreenCode = 'fisik' | 'shift_malam' | 'penempatan_daerah' | 'sim' | 'bahasa_jepang';
export type SswFieldStatus = 'open' | 'closed' | 'upcoming';
export type SswChoiceStatus = 'Masuk 3 teratas' | 'Di luar 3 teratas';

export interface SswDimensionProfile {
  physical_outdoor: number;
  people_interaction: number;
  careful_repetitive: number;
  machine_technical: number;
  cleanliness_hygiene: number;
  shift_irregular: number;
}

export const SSW_PART1_ITEMS: { text: string; dimension: SswDimensionKey }[] = [
  { text: 'Saya kuat dan nyaman bekerja berjam-jam berdiri atau mengangkat barang.', dimension: 'physical_outdoor' },
  { text: 'Saya tidak keberatan bekerja di luar ruangan saat panas atau dingin.', dimension: 'physical_outdoor' },
  { text: 'Saya senang membantu dan berbicara dengan orang.', dimension: 'people_interaction' },
  { text: 'Saya sabar menghadapi orang yang lambat atau rewel.', dimension: 'people_interaction' },
  { text: 'Saya betah mengerjakan hal yang sama berulang-ulang dengan rapi.', dimension: 'careful_repetitive' },
  { text: 'Saya jarang salah menghitung atau menyusun barang.', dimension: 'careful_repetitive' },
  { text: 'Saya penasaran cara kerja mesin dan senang mengutak-atik.', dimension: 'machine_technical' },
  { text: 'Saya cepat paham alat atau peralatan baru.', dimension: 'machine_technical' },
  { text: 'Saya terbiasa dan senang membersihkan dan merapikan.', dimension: 'cleanliness_hygiene' },
  { text: 'Saya disiplin menjaga kebersihan diri dan tempat kerja.', dimension: 'cleanliness_hygiene' },
  { text: 'Saya tidak masalah kerja malam atau akhir pekan.', dimension: 'shift_irregular' },
  { text: 'Saya bisa tidur dan istirahat teratur meski jadwal berubah.', dimension: 'shift_irregular' },
];

export const SSW_SCREEN_ITEMS: {
  code: SswScreenCode;
  topic: string;
  failLabel: string;
  text: string;
}[] = [
  { code: 'fisik', topic: 'Kesehatan fisik', failLabel: 'kesehatan fisik', text: 'Sehat dan kuat untuk kerja fisik berat?' },
  { code: 'shift_malam', topic: 'Jadwal kerja', failLabel: 'shift malam', text: 'Bersedia kerja malam / shift?' },
  {
    code: 'penempatan_daerah',
    topic: 'Penempatan',
    failLabel: 'penempatan daerah',
    text: 'Bersedia ditempatkan di daerah pedesaan atau pesisir?',
  },
  { code: 'sim', topic: 'SIM', failLabel: 'SIM', text: 'Punya atau mau mengurus SIM kendaraan?' },
  {
    code: 'bahasa_jepang',
    topic: 'Bahasa Jepang',
    failLabel: 'bahasa Jepang',
    text: 'Sudah atau akan belajar bahasa Jepang (minimal setara N4)?',
  },
];

export interface SswFieldDefinition {
  code: string;
  name: string;
  cluster: SswClusterCode;
  duties: string;
  note: string | null;
  status: SswFieldStatus;
}

/** Section 7 order. The picker uses this sequence. */
export const SSW_FIELDS: SswFieldDefinition[] = [
  {
    code: 'nursing_care',
    name: 'Nursing care (Kaigo)',
    cluster: 'A',
    duties: 'Membantu lansia dan penyandang disabilitas sehari-hari (mandi, makan, toilet, berpindah), rekreasi, dan perawatan fisik di panti.',
    note: 'Ada tes bahasa tambahan khusus kaigo.',
    status: 'open',
  },
  {
    code: 'building_cleaning',
    name: 'Building cleaning',
    cluster: 'B',
    duties: 'Membersihkan gedung kantor, fasilitas medis, dan pusat belanja; menjaga sanitasi lantai dan area publik.',
    note: null,
    status: 'open',
  },
  {
    code: 'industrial_products',
    name: 'Industrial products manufacturing',
    cluster: 'C',
    duties: 'Pengolahan logam, perakitan elektronik dan mesin, cetak, beton pracetak, dan tekstil industri.',
    note: null,
    status: 'open',
  },
  {
    code: 'construction',
    name: 'Construction',
    cluster: 'D',
    duties: 'Pekerjaan sipil, struktur gedung, bekisting, pembesian, pengecoran, serta instalasi dan perbaikan infrastruktur.',
    note: 'Kerja di ketinggian, lokasi proyek berpindah.',
    status: 'open',
  },
  {
    code: 'shipbuilding',
    name: 'Shipbuilding & marine',
    cluster: 'C',
    duties: 'Mengelas pelat lambung, mengecat kapal, fabrikasi pipa, merakit mesin utama, merawat listrik kapal.',
    note: null,
    status: 'open',
  },
  {
    code: 'automobile_maintenance',
    name: 'Automobile maintenance',
    cluster: 'E',
    duties: 'Inspeksi rutin kendaraan (Shaken), perbaikan mesin dan sasis, kelistrikan, perawatan menyeluruh di bengkel resmi.',
    note: null,
    status: 'open',
  },
  {
    code: 'aviation',
    name: 'Aviation',
    cluster: 'E',
    duties: 'Ground handling (kargo/bagasi, marshalling, memindahkan pesawat) dan perawatan rutin pesawat.',
    note: null,
    status: 'open',
  },
  {
    code: 'accommodation',
    name: 'Accommodation (hotel)',
    cluster: 'A',
    duties: 'Resepsionis, layanan pelanggan, pengelolaan reservasi kamar, dan operasional restoran di hotel.',
    note: null,
    status: 'open',
  },
  {
    code: 'motor_vehicle_transport',
    name: 'Motor vehicle transport',
    cluster: 'F',
    duties: 'Mengemudi truk kargo, bus penumpang, atau taksi. Butuh SIM Jepang yang sesuai.',
    note: 'Butuh SIM Jepang yang sesuai. Syarat bahasa JLPT N3.',
    status: 'open',
  },
  {
    code: 'railway',
    name: 'Railway',
    cluster: 'E',
    duties: 'Perawatan jalur dan listrik kereta, pemeliharaan gerbong, operasional stasiun, pengemudi/masinis dan kondektur.',
    note: 'Syarat bahasa JLPT N3.',
    status: 'open',
  },
  {
    code: 'agriculture',
    name: 'Agriculture',
    cluster: 'D',
    duties: 'Budidaya sayur dan buah (olah tanah, tanam, sortir) serta peternakan (susu, sapi, babi, unggas).',
    note: 'Ritme musiman, kerja mulai pagi.',
    status: 'open',
  },
  {
    code: 'fisheries',
    name: 'Fisheries',
    cluster: 'D',
    duties: 'Penangkapan ikan, pengelolaan alat tangkap, budidaya biota air, dan penanganan pasca-panen.',
    note: 'Bisa berhari-hari di laut.',
    status: 'open',
  },
  {
    code: 'food_beverage',
    name: 'Food & beverage manufacturing',
    cluster: 'C',
    duties: 'Pengolahan makanan skala pabrik: pemotongan daging, hasil laut, makanan siap saji, roti, minuman.',
    note: null,
    status: 'open',
  },
  {
    code: 'food_service',
    name: 'Food service (restoran)',
    cluster: 'A',
    duties: 'Menyiapkan dan memasak makanan, melayani pelanggan, kasir, dan kebersihan toko.',
    note: 'Berhenti menerima pendaftar baru sejak 13 April 2026.',
    status: 'closed',
  },
  {
    code: 'forestry',
    name: 'Forestry',
    cluster: 'D',
    duties: 'Pembibitan tanaman hutan, pemeliharaan hutan, pemangkasan, penjarangan, penebangan dan pemanenan kayu.',
    note: 'Lokasi terpencil, memakai alat potong.',
    status: 'open',
  },
  {
    code: 'timber',
    name: 'Timber industry',
    cluster: 'D',
    duties: 'Mengolah kayu gelondongan di sawmill, memproses kayu lapis (plywood), dan bahan bangunan berbasis kayu.',
    note: 'Umumnya di pabrik, dalam ruangan.',
    status: 'open',
  },
  {
    code: 'resource_recycling',
    name: 'Resource recycling',
    cluster: 'F',
    duties: 'Memilah limbah industri, memproses ulang, memecah material daur ulang, mengelola limbah.',
    note: 'Bidang baru, perekrutan mulai 2027.',
    status: 'upcoming',
  },
  {
    code: 'linen_supply',
    name: 'Linen supply',
    cluster: 'B',
    duties: 'Mencuci, menyetrika, sterilisasi, mengemas dan menyalurkan linen untuk fasilitas medis dan hotel.',
    note: 'Bidang baru, perekrutan mulai 2027.',
    status: 'upcoming',
  },
  {
    code: 'logistics_warehousing',
    name: 'Logistics warehousing',
    cluster: 'F',
    duties: 'Menerima barang, cek kualitas, menyimpan, picking, pengepakan, dan manajemen rantai pasok.',
    note: 'Bidang baru, perekrutan mulai 2027.',
    status: 'upcoming',
  },
];

export interface SswClusterDefinition {
  code: SswClusterCode;
  name: string;
  /** Spreadsheet column. 1 = A ... 6 = F. Earlier columns win an exact percent tie. */
  column: number;
  profile: SswDimensionProfile;
  screens: SswScreenCode[];
  /** Section 5 order, used when the cluster is shown in the result. */
  fieldCodes: string[];
  note: string;
}

export const SSW_CLUSTERS: SswClusterDefinition[] = [
  {
    code: 'A',
    name: 'Merawat & melayani',
    column: 1,
    profile: {
      physical_outdoor: 3,
      people_interaction: 5,
      careful_repetitive: 3,
      machine_technical: 1,
      cleanliness_hygiene: 4,
      shift_irregular: 5,
    },
    screens: ['shift_malam', 'bahasa_jepang'],
    fieldCodes: ['nursing_care', 'accommodation', 'food_service'],
    note: 'Nursing care memiliki tes bahasa tambahan. Food service berhenti menerima pendaftar baru sejak 13 April 2026.',
  },
  {
    code: 'B',
    name: 'Bersih & rapi',
    column: 2,
    profile: {
      physical_outdoor: 2,
      people_interaction: 2,
      careful_repetitive: 4,
      machine_technical: 2,
      cleanliness_hygiene: 5,
      shift_irregular: 3,
    },
    screens: ['bahasa_jepang'],
    fieldCodes: ['building_cleaning', 'linen_supply'],
    note: 'Linen supply adalah bidang baru. Perekrutan mulai 2027.',
  },
  {
    code: 'C',
    name: 'Produksi & presisi',
    column: 3,
    profile: {
      physical_outdoor: 2,
      people_interaction: 1,
      careful_repetitive: 5,
      machine_technical: 4,
      cleanliness_hygiene: 4,
      shift_irregular: 3,
    },
    screens: ['shift_malam', 'bahasa_jepang'],
    fieldCodes: ['industrial_products', 'food_beverage', 'shipbuilding'],
    note: 'Kerja pabrik menuntut presisi, ritme rutin, dan higiene produksi.',
  },
  {
    code: 'D',
    name: 'Fisik & lapangan',
    column: 4,
    profile: {
      physical_outdoor: 5,
      people_interaction: 2,
      careful_repetitive: 2,
      machine_technical: 3,
      cleanliness_hygiene: 2,
      shift_irregular: 2,
    },
    screens: ['fisik', 'penempatan_daerah', 'bahasa_jepang'],
    fieldCodes: ['construction', 'agriculture', 'fisheries', 'forestry', 'timber'],
    note: 'Banyak pekerjaan berlangsung di luar ruangan dan di daerah, dengan tuntutan fisik yang berat.',
  },
  {
    code: 'E',
    name: 'Mesin & teknis',
    column: 5,
    profile: {
      physical_outdoor: 3,
      people_interaction: 2,
      careful_repetitive: 4,
      machine_technical: 5,
      cleanliness_hygiene: 2,
      shift_irregular: 3,
    },
    screens: ['shift_malam', 'bahasa_jepang'],
    fieldCodes: ['automobile_maintenance', 'aviation', 'railway'],
    note: 'Kluster ini membutuhkan minat teknis dan ketelitian yang tinggi.',
  },
  {
    code: 'F',
    name: 'Kendaraan & logistik',
    column: 6,
    profile: {
      physical_outdoor: 4,
      people_interaction: 2,
      careful_repetitive: 3,
      machine_technical: 3,
      cleanliness_hygiene: 2,
      shift_irregular: 4,
    },
    screens: ['fisik', 'shift_malam', 'sim', 'bahasa_jepang'],
    fieldCodes: ['motor_vehicle_transport', 'logistics_warehousing', 'resource_recycling'],
    note: 'Logistics warehousing dan resource recycling mulai direkrut pada 2027. Motor vehicle transport membutuhkan SIM.',
  },
];

export function fieldStatusLabel(status: SswFieldStatus | string | null | undefined): string | null {
  if (status === 'closed') return 'Tidak menerima pendaftar baru';
  if (status === 'upcoming') return 'Perekrutan mulai 2027';
  return null;
}

export function isSswTestCode(code: string | null | undefined): boolean {
  return String(code || '').trim().toLowerCase() === SSW_TEST_CODE;
}

export function clusterLabel(cluster: { code: string; name: string }): string {
  return `${cluster.code}. ${cluster.name}`;
}

const FIELD_BY_CODE = new Map(SSW_FIELDS.map((field) => [field.code, field]));
const FIELD_BY_NAME = new Map(SSW_FIELDS.map((field) => [field.name.trim().toLowerCase(), field]));
const CLUSTER_BY_CODE = new Map(SSW_CLUSTERS.map((cluster) => [cluster.code, cluster]));
const SCREEN_BY_CODE = new Map(SSW_SCREEN_ITEMS.map((item) => [item.code, item]));

export function fieldByCode(code: string): SswFieldDefinition {
  const field = FIELD_BY_CODE.get(code);
  if (!field) throw new Error(`Unknown SSW field: ${code}`);
  return field;
}

export function resolveFieldCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return null;
  if (FIELD_BY_CODE.has(text)) return text;
  return FIELD_BY_NAME.get(text.toLowerCase())?.code ?? null;
}

export function sswMatchPercent(totalDifference: number | null): number | null {
  if (totalDifference == null || !Number.isFinite(totalDifference)) return null;
  return 100 - (totalDifference / SSW_MATCH_DENOMINATOR) * 100;
}

/** Excel tie-break. Column 1 (A) subtracts the smallest amount, so A wins an exact tie. */
export function sswRankScore(matchPercent: number, columnIndex: number): number {
  return matchPercent - columnIndex / 1_000_000;
}

export function formatSswScore(value: number): string {
  if (!Number.isFinite(value)) return '-';
  return value.toFixed(1).replace('.', ',');
}

/** One decimal for participants. Integers omit the decimal. Ranking still uses the full percent. */
export function formatSswPercent(value: number): string {
  if (!Number.isFinite(value)) return '-';
  const rounded = Math.round(value * 10) / 10;
  const [whole, frac] = Math.abs(rounded).toFixed(1).split('.');
  const sign = rounded < 0 ? '-' : '';
  if (frac === '0') return `${sign}${whole}%`;
  return `${sign}${whole},${frac}%`;
}

export function sswDimensionScores(
  itemPoints: Array<number | null | undefined>
): Record<SswDimensionKey, number | null> {
  const scores = {} as Record<SswDimensionKey, number | null>;
  SSW_DIMENSIONS.forEach((dimension, index) => {
    const first = itemPoints[index * 2];
    const second = itemPoints[index * 2 + 1];
    const bothFilled =
      typeof first === 'number' &&
      typeof second === 'number' &&
      first > 0 &&
      second > 0;
    scores[dimension.key] = bothFilled ? (first + second) / 2 : null;
  });
  return scores;
}

export function sswClusterDifference(
  participant: Record<SswDimensionKey, number | null>,
  profile: SswDimensionProfile
): number | null {
  let sum = 0;
  for (const dimension of SSW_DIMENSIONS) {
    const score = participant[dimension.key];
    if (score == null) return null;
    sum += Math.abs(score - profile[dimension.key]);
  }
  return sum;
}

/**
 * A blank answer is not "Tidak", so it does not raise a constraint.
 * The submit path still requires every screen item so the flag is not silently clear.
 */
export function sswConstraintForCluster(
  clusterCode: SswClusterCode,
  screens: Partial<Record<SswScreenCode, string | null | undefined>>
): { items: string[]; label: string } {
  const cluster = CLUSTER_BY_CODE.get(clusterCode);
  if (!cluster) return { items: [], label: NO_CONSTRAINT };
  const failed: string[] = [];
  for (const screenCode of cluster.screens) {
    const raw = screens[screenCode];
    const text = raw == null ? '' : String(raw).trim().toLowerCase();
    if (text === 'tidak') {
      failed.push(SCREEN_BY_CODE.get(screenCode)?.failLabel || screenCode);
    }
  }
  if (failed.length === 0) return { items: [], label: NO_CONSTRAINT };
  return { items: failed, label: `Kendala: ${failed.join(', ')}` };
}

export interface SswFieldView {
  code: string;
  name: string;
  duties: string;
  note: string | null;
  status: SswFieldStatus;
  status_label: string | null;
}

export interface SswClusterScore {
  code: SswClusterCode;
  name: string;
  label: string;
  column: number;
  total_difference: number;
  match_percent: number;
  match_display: string;
  rank_score: number;
  rank: number;
  constraint: string;
  constraint_items: string[];
  note: string;
  fields: SswFieldView[];
}

export interface SswChoiceScore {
  order: number;
  field_code: string;
  field_name: string;
  duties: string;
  note: string | null;
  status: SswFieldStatus;
  status_label: string | null;
  cluster_code: SswClusterCode;
  cluster_label: string;
  cluster_match_percent: number;
  cluster_match_display: string;
  cluster_rank: number;
  choice_status: SswChoiceStatus;
}

export interface SswScore {
  completed: true;
  instrument: 'ssw';
  dimension_scores: Record<SswDimensionKey, number>;
  dimension_display: Record<SswDimensionKey, string>;
  clusters: Record<SswClusterCode, SswClusterScore>;
  top3: SswClusterScore[];
  choices: SswChoiceScore[];
  cluster_level_note: string;
  constraint_note: string;
}

export interface SswIncompleteScore {
  completed: false;
  missing: number[];
  error: string;
}

function readSlots(answers: unknown): unknown[] {
  const slots: unknown[] = Array.from({ length: SSW_QUESTION_COUNT }, () => undefined);
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return slots;
  for (const [key, value] of Object.entries(answers as Record<string, unknown>)) {
    const index = Number(key);
    if (!Number.isInteger(index) || index < 0 || index >= SSW_QUESTION_COUNT) continue;
    slots[index] = value;
  }
  return slots;
}

export function parseSswLikert(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5) return value;
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^([1-5])\b/);
  return match ? Number(match[1]) : null;
}

export function parseSswYesNo(value: unknown): 'ya' | 'tidak' | null {
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  if (text === 'ya') return 'ya';
  if (text === 'tidak') return 'tidak';
  return null;
}

export function readChoiceCodes(value: unknown): string[] | null {
  let raw: unknown[] | null = null;
  if (Array.isArray(value)) raw = value;
  else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.ranks)) raw = record.ranks;
    else if (record['1'] != null || record['2'] != null || record['3'] != null) {
      raw = [record['1'], record['2'], record['3']];
    }
  }
  if (!raw || raw.length !== 3) return null;
  const codes = raw.map((entry) => resolveFieldCode(entry));
  if (codes.some((code) => !code)) return null;
  const unique = new Set(codes);
  if (unique.size !== 3) return null;
  return codes as string[];
}

export function isRankedChoiceComplete(value: unknown): boolean {
  return readChoiceCodes(value) != null;
}

export function formatRankedChoiceAnswer(value: unknown): string | null {
  const codes = readChoiceCodes(value);
  if (codes) {
    return codes.map((code, index) => `${index + 1}. ${fieldByCode(code).name}`).join(', ');
  }
  if (!Array.isArray(value)) return null;
  const parts = value
    .map((entry, index) => {
      const code = resolveFieldCode(entry);
      const name = code ? fieldByCode(code).name : typeof entry === 'string' ? entry.trim() : '';
      return name ? `${index + 1}. ${name}` : null;
    })
    .filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(', ') : null;
}

function fieldView(field: SswFieldDefinition): SswFieldView {
  return {
    code: field.code,
    name: field.name,
    duties: field.duties,
    note: field.note,
    status: field.status,
    status_label: fieldStatusLabel(field.status),
  };
}

function incomplete(missing: number[]): SswIncompleteScore {
  return { completed: false, missing, error: SSW_INCOMPLETE_ERROR };
}

export function calculateSswScore(answers: unknown): SswScore | SswIncompleteScore {
  const slots = readSlots(answers);
  const missing: number[] = [];
  const points: Array<number | null> = [];

  for (let index = 0; index < SSW_PART1_COUNT; index += 1) {
    const parsed = parseSswLikert(slots[index]);
    points.push(parsed);
    if (parsed == null) missing.push(index + 1);
  }

  const screens: Partial<Record<SswScreenCode, string | null>> = {};
  SSW_SCREEN_ITEMS.forEach((item, offset) => {
    const slot = SSW_PART1_COUNT + offset;
    const parsed = parseSswYesNo(slots[slot]);
    screens[item.code] = parsed;
    if (parsed == null) missing.push(slot + 1);
  });

  const choiceCodes = readChoiceCodes(slots[SSW_QUESTION_COUNT - 1]);
  if (!choiceCodes) missing.push(SSW_QUESTION_COUNT);

  const dimensionScores = sswDimensionScores(points);
  const dimensionMissing = SSW_DIMENSIONS.some((dimension) => dimensionScores[dimension.key] == null);
  if (missing.length > 0 || dimensionMissing) {
    return incomplete([...new Set(missing)].sort((a, b) => a - b));
  }

  const scoredDimensions = dimensionScores as Record<SswDimensionKey, number>;
  const clusters = {} as Record<SswClusterCode, SswClusterScore>;

  for (const cluster of SSW_CLUSTERS) {
    const total = sswClusterDifference(scoredDimensions, cluster.profile);
    if (total == null) return incomplete(missing.length ? missing : [1]);
    const match = sswMatchPercent(total);
    if (match == null) return incomplete([1]);
    const constraint = sswConstraintForCluster(cluster.code, screens);
    clusters[cluster.code] = {
      code: cluster.code,
      name: cluster.name,
      label: clusterLabel(cluster),
      column: cluster.column,
      total_difference: total,
      match_percent: match,
      match_display: formatSswPercent(match),
      rank_score: sswRankScore(match, cluster.column),
      rank: 0,
      constraint: constraint.label,
      constraint_items: constraint.items,
      note: cluster.note,
      fields: cluster.fieldCodes.map((code) => fieldView(fieldByCode(code))),
    };
  }

  const ordered = SSW_CLUSTERS.map((cluster) => clusters[cluster.code]).sort((left, right) => {
    if (left.rank_score !== right.rank_score) return right.rank_score - left.rank_score;
    return left.column - right.column;
  });
  ordered.forEach((cluster, index) => {
    cluster.rank = index + 1;
  });

  const choices: SswChoiceScore[] = choiceCodes!.map((code, index) => {
    const field = fieldByCode(code);
    const cluster = clusters[field.cluster];
    return {
      order: index + 1,
      field_code: field.code,
      field_name: field.name,
      duties: field.duties,
      note: field.note,
      status: field.status,
      status_label: fieldStatusLabel(field.status),
      cluster_code: field.cluster,
      cluster_label: cluster.label,
      cluster_match_percent: cluster.match_percent,
      cluster_match_display: cluster.match_display,
      cluster_rank: cluster.rank,
      choice_status: cluster.rank <= TOP_N ? 'Masuk 3 teratas' : 'Di luar 3 teratas',
    };
  });

  const dimensionDisplay = {} as Record<SswDimensionKey, string>;
  for (const dimension of SSW_DIMENSIONS) {
    dimensionDisplay[dimension.key] = formatSswScore(scoredDimensions[dimension.key]);
  }

  return {
    completed: true,
    instrument: 'ssw',
    dimension_scores: scoredDimensions,
    dimension_display: dimensionDisplay,
    clusters,
    top3: ordered.slice(0, TOP_N),
    choices,
    cluster_level_note: SSW_CLUSTER_LEVEL_NOTE,
    constraint_note: SSW_CONSTRAINT_NOTE,
  };
}

export function isSswScore(value: unknown): value is SswScore {
  if (!value || typeof value !== 'object') return false;
  const score = value as Partial<SswScore>;
  return score.completed === true && score.instrument === 'ssw' && Array.isArray(score.top3) && Array.isArray(score.choices);
}

export interface SswReportModel {
  title: string;
  headline: string;
  clusterLevelNote: string;
  constraintNote: string;
  dimensions: { key: SswDimensionKey; label: string; display: string }[];
  ranking: SswClusterScore[];
  top3: SswClusterScore[];
  choices: SswChoiceScore[];
}

export function sswReportModel(code: string | null | undefined, scoring: unknown): SswReportModel | null {
  const normalized = String(code || '').trim().toLowerCase();
  if (normalized && normalized !== SSW_TEST_CODE) return null;
  if (!isSswScore(scoring)) return null;
  const ranking = SSW_CLUSTERS.map((cluster) => scoring.clusters?.[cluster.code]).filter(
    (cluster): cluster is SswClusterScore => Boolean(cluster && cluster.code)
  );
  if (ranking.length !== SSW_CLUSTERS.length || scoring.top3.length === 0) return null;
  const ordered = [...ranking].sort((left, right) => left.rank - right.rank);
  const headline = `3 kluster teratas: ${scoring.top3
    .map((cluster) => `${cluster.label} (${cluster.match_display})`)
    .join(', ')}`;
  return {
    title: SSW_TEST_NAME,
    headline,
    clusterLevelNote: scoring.cluster_level_note || SSW_CLUSTER_LEVEL_NOTE,
    constraintNote: scoring.constraint_note || SSW_CONSTRAINT_NOTE,
    dimensions: SSW_DIMENSIONS.map((dimension) => ({
      key: dimension.key,
      label: dimension.label,
      display: scoring.dimension_display?.[dimension.key] || formatSswScore(scoring.dimension_scores[dimension.key]),
    })),
    ranking: ordered,
    top3: scoring.top3,
    choices: scoring.choices,
  };
}

export function sswSummaryText(code: string | null | undefined, scoring: unknown): string | null {
  const model = sswReportModel(code, scoring);
  if (!model) return null;
  return model.headline;
}

export interface SswQuestionDefinition {
  question_type: 'scale' | 'yes_no' | 'ranked_choice';
  order_number: number;
  question_data: Record<string, unknown>;
}

export function buildSswQuestionDefinitions(): SswQuestionDefinition[] {
  const partOne: SswQuestionDefinition[] = SSW_PART1_ITEMS.map((item, index) => ({
    question_type: 'scale',
    order_number: index + 1,
    question_data: {
      text: item.text,
      part: 1,
      part_label: 'Bagian 1',
      part_instruction: SSW_PART1_INSTRUCTION,
      dimension: item.dimension,
      options: ['1', '2', '3', '4', '5'],
      option_labels: ['Sangat tidak setuju', '', '', '', 'Sangat setuju'],
    },
  }));

  const partTwo: SswQuestionDefinition[] = SSW_SCREEN_ITEMS.map((item, index) => ({
    question_type: 'yes_no',
    order_number: SSW_PART1_COUNT + index + 1,
    question_data: {
      text: item.text,
      part: 2,
      part_label: 'Bagian 2',
      part_instruction: SSW_PART2_INSTRUCTION,
      screen_code: item.code,
      topic: item.topic,
      options: ['Ya', 'Tidak'],
    },
  }));

  const partThree: SswQuestionDefinition = {
    question_type: 'ranked_choice',
    order_number: SSW_QUESTION_COUNT,
    question_data: {
      text: SSW_PART3_INSTRUCTION,
      part: 3,
      part_label: 'Bagian 3',
      part_instruction: SSW_PART3_INSTRUCTION,
      helper: SSW_PART3_HELPER,
      fields: SSW_FIELDS.map((field) => ({
        code: field.code,
        name: field.name,
        cluster: field.cluster,
        duties: field.duties,
        note: field.note,
        status: field.status,
        status_label: fieldStatusLabel(field.status),
      })),
    },
  };

  return [...partOne, ...partTwo, partThree];
}

export function sswScoringConfigData(): Record<string, unknown> {
  return {
    score: SSW_FORMULA_TYPE,
    administration_mode: 'self',
    match_denominator: SSW_MATCH_DENOMINATOR,
    tie_break: 'column_order_a_to_f',
    cluster_level: true,
    profiles: Object.fromEntries(SSW_CLUSTERS.map((cluster) => [cluster.code, cluster.profile])),
    screens: Object.fromEntries(SSW_CLUSTERS.map((cluster) => [cluster.code, cluster.screens])),
    disclaimer: SSW_CLUSTER_LEVEL_NOTE,
  };
}
