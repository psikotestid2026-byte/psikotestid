import type { Metadata } from "next";
import localFont from "next/font/local";
import { HomeDeck } from "@/components/home/home-deck";
import { HomeNav } from "@/components/home/home-nav";
import { LandingSections } from "@/components/home/landing-sections";

const plusJakarta = localFont({
  src: "../fonts/plus-jakarta-sans-latin.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-home-display",
});

const inter = localFont({
  src: "../fonts/inter-latin.woff2",
  weight: "400 600",
  display: "swap",
  variable: "--font-home-body",
});

const title = "Ruang Tes | Asesmen Psikologi untuk HR dan Organisasi";
const description =
  "Platform B2B untuk menyelenggarakan asesmen psikologi massal, rekrutmen, dan penjurusan sekolah. Buat tautan, kirimkan kepada peserta, dan terima laporan PDF secara otomatis.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    locale: "id_ID",
    type: "website",
    siteName: "Ruang Tes",
    url: "https://ruangtes.theaim.id",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  alternates: {
    canonical: "https://ruangtes.theaim.id",
  },
};

export default function PublicPage() {
  return (
    <div className={`${plusJakarta.variable} ${inter.variable} home-root min-h-screen overflow-x-clip antialiased`}>
      <HomeNav />
      <main>
        <HomeDeck>
          <LandingSections />
        </HomeDeck>
      </main>
    </div>
  );
}
