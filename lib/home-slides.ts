export const HOME_SLIDES = [
  { id: "beranda", label: "Beranda" },
  { id: "statistik", label: "Statistik" },
  { id: "tantangan", label: "Tantangan" },
  { id: "tentang", label: "Tentang" },
  { id: "fondasi", label: "Fondasi" },
  { id: "untuk-siapa", label: "Untuk siapa" },
  { id: "cara-kerja", label: "Cara kerja" },
  { id: "instrumen", label: "Instrumen" },
  { id: "identitas", label: "Identitas" },
  { id: "mandiri", label: "Kemandirian" },
  { id: "integritas", label: "Integritas" },
  { id: "privasi", label: "Privasi" },
  { id: "konsultasi", label: "Konsultasi" },
  { id: "mulai", label: "Mulai" },
] as const;

export type HomeSlideId = (typeof HOME_SLIDES)[number]["id"];

export function homeSlideIndex(id: string): number {
  return HOME_SLIDES.findIndex((slide) => slide.id === id);
}
