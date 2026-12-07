import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  Download,
  Fingerprint,
  GraduationCap,
  History,
  Link2,
  Lock,
  MessageCircle,
  MessageSquare,
  Settings2,
  ShieldCheck,
  Smile,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { HomeFooter } from "@/components/home/home-footer";
import { ADMIN_SIGNUP_HREF, consultWhatsAppHref } from "@/lib/site-config";

const primaryBtn =
  "inline-flex min-h-11 items-center justify-center rounded-[9px] bg-[#C1272D] px-5 py-3 text-center font-display-home text-sm font-semibold text-white transition-colors hover:bg-[#8F1519] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1272D]";

const secondaryBtn =
  "inline-flex min-h-11 items-center justify-center rounded-[9px] border border-[#E4E1D8] bg-white px-5 py-3 text-center font-display-home text-sm font-semibold text-[#1C1C1C] transition-colors hover:bg-[#F1EFEA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1272D]";

const ghostDarkBtn =
  "inline-flex min-h-11 items-center justify-center rounded-[9px] border border-white/40 bg-transparent px-5 py-3 text-center font-display-home text-sm font-semibold text-[#F5F3EE] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5A623]";

const PARTNERS = [
  { src: "/partners/tokopedia.webp", alt: "Logo Tokopedia", width: 123, height: 120 },
  { src: "/partners/telkomsel.webp", alt: "Logo Telkomsel", width: 256, height: 120 },
  { src: "/partners/tig.webp", alt: "Logo TIG", width: 235, height: 120 },
  { src: "/partners/gf.webp", alt: "Logo GF", width: 238, height: 120 },
  { src: "/partners/mai.webp", alt: "Logo MAI", width: 155, height: 46 },
  { src: "/partners/mulia.webp", alt: "Logo Mulia University", width: 268, height: 120 },
] as const;

function Watermark({ color }: { color: string }) {
  return (
    <svg
      viewBox="0 0 800 200"
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-1/2 w-[140%] -translate-x-1/2 opacity-[0.06]"
    >
      <path
        d="M0 200 L120 40 L240 200 L360 60 L480 200 L600 40 L720 200 L800 100"
        stroke={color}
        strokeWidth="14"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Section({
  id,
  dark = false,
  center = false,
  watermark,
  footer,
  children,
}: {
  id: string;
  dark?: boolean;
  center?: boolean;
  watermark?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      data-slide={id}
      className={`home-slide relative scroll-mt-20 overflow-hidden ${
        dark ? "bg-[#1C1C1C] text-[#F5F3EE]" : "bg-[#FAF8F5] text-[#1C1C1C]"
      }`}
    >
      <div
        className={`relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-center px-5 py-16 sm:px-8 sm:py-20 lg:h-full lg:max-w-[1180px] lg:flex-1 lg:px-16 lg:py-8 ${
          center ? "text-center" : ""
        }`}
      >
        {children}
      </div>
      {footer}
      {watermark ? <Watermark color={watermark} /> : null}
    </section>
  );
}

function Eyebrow({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p
      className={`font-display-home mb-3 text-xs font-semibold uppercase tracking-[0.14em] ${
        dark ? "text-[#F5A623]" : "text-[#C1272D]"
      }`}
    >
      {children}
    </p>
  );
}

function Headline({
  as: Tag = "h2",
  dark = false,
  center = false,
  children,
}: {
  as?: "h1" | "h2";
  dark?: boolean;
  center?: boolean;
  children: ReactNode;
}) {
  return (
    <Tag
      className={`max-w-[34rem] text-[1.75rem] font-bold leading-[1.18] tracking-[-0.01em] sm:text-4xl lg:text-[2.45rem] lg:leading-[1.12] ${
        center ? "mx-auto lg:max-w-5xl" : "lg:max-w-[44rem]"
      } ${dark ? "text-[#F5F3EE]" : "text-[#1C1C1C]"}`}
    >
      {children}
    </Tag>
  );
}

function Body({
  children,
  dark = false,
  center = false,
}: {
  children: ReactNode;
  dark?: boolean;
  center?: boolean;
}) {
  return (
    <p
      className={`mt-4 max-w-[65ch] text-base leading-relaxed ${center ? "mx-auto" : ""} ${
        dark ? "text-[#C9C6BE]" : "text-[#3A3A38]"
      }`}
    >
      {children}
    </p>
  );
}

function Accent({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return <span className={dark ? "text-[#F5A623]" : "text-[#C1272D]"}>{children}</span>;
}

const lightCard = "flex h-full flex-col rounded-xl border border-[#E4E1D8] bg-white p-5 shadow-sm";
const darkCard = "flex h-full flex-col rounded-xl border border-white/15 bg-white/[0.05] p-5";

function PartnerLogo({
  src,
  alt,
  width,
  height,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
}) {
  return (
    <span className="inline-flex items-center mix-blend-multiply">
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        className="w-auto object-contain grayscale transition duration-200 hover:grayscale-0"
        style={{ width: "auto", height: "2.5rem" }}
      />
    </span>
  );
}

export function LandingSections() {
  const consultHref = consultWhatsAppHref();

  return (
    <>
      <Section id="beranda" center>
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#E4E1D8] bg-[#F1EFEA] py-1.5 pr-3.5 pl-1.5 lg:mb-4">
          <Image
            src="/brand/theaim-icon.png"
            alt=""
            width={300}
            height={131}
            className="h-4 w-auto object-contain"
            style={{ width: "auto", height: "1rem" }}
          />
          <span className="font-display-home text-xs font-semibold text-[#6B6B68]">
            Bagian dari ekosistem theaim.id
          </span>
        </div>
        <p className="font-display-home text-4xl font-extrabold tracking-tight sm:text-5xl">
          <span className="text-[#1C1C1C]">ruang</span>
          <span className="text-[#C1272D]">tes</span>
        </p>
        <p className="mt-1 text-sm tracking-wide text-[#6B6B68]">ruangtes.theaim.id</p>
        <div className="mt-6 lg:mt-4">
          <Eyebrow>Solusi untuk HR, sekolah, dan organisasi</Eyebrow>
        </div>
        <Headline as="h1" center>
          Kelola asesmen psikologi tim Anda dalam <Accent>satu dasbor.</Accent>
        </Headline>
        <Body center>
          Platform B2B untuk menyelenggarakan asesmen psikologi massal, rekrutmen, dan penjurusan
          sekolah. Buat tautan, kirimkan kepada peserta, lalu terima laporan PDF secara otomatis.
        </Body>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:mt-6">
          <Link href={ADMIN_SIGNUP_HREF} className={primaryBtn}>
            Coba Dasbor Gratis
          </Link>
          <a href="#cara-kerja" className={secondaryBtn}>
            Lihat Cara Kerja
          </a>
        </div>
        <p className="font-display-home mt-8 text-sm font-semibold tracking-wide text-[#6B6B68] lg:mt-5">
          Arah. Tumbuh. Berdampak.
        </p>
      </Section>

      <Section id="statistik">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
          <div>
            <Eyebrow>Asesmen komprehensif</Eyebrow>
            <Headline>
              Tersedia <Accent>10+ alat tes terstandar</Accent>, dan jumlahnya terus bertambah.
            </Headline>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                { value: "100K+", label: "Laporan dihasilkan" },
                { value: "100%", label: "Data terenkripsi dan aman" },
              ].map((item) => (
                <div key={item.label} className={lightCard}>
                  <p className="font-display-home text-4xl font-extrabold leading-none text-[#C1272D] lg:text-5xl">
                    {item.value}
                  </p>
                  <p className="mt-2 text-sm font-medium text-[#3A3A38]">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-10 border-t border-[#E4E1D8] pt-8 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
            <p className="font-display-home text-center text-xs font-semibold tracking-[0.12em] text-[#6B6B68] uppercase lg:text-left">
              Mitra kami (500+ perusahaan dan sekolah)
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-6 lg:grid lg:grid-cols-2 lg:justify-items-start lg:gap-x-8 lg:gap-y-5">
              {PARTNERS.map((partner) => (
                <PartnerLogo key={partner.src} {...partner} />
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section id="tantangan" dark watermark="#F5A623">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <div>
        <Eyebrow dark>Tantangan yang dihadapi</Eyebrow>
        <Headline dark>
          Asesmen sering berhenti di kertas, <Accent dark>belum menjadi pemahaman yang dapat digunakan.</Accent>
        </Headline>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 lg:mt-0 lg:grid-cols-1">
          {[
            {
              pill: "Lambat",
              text: "Skoring manual dan rekap hasil dapat memakan waktu berhari-hari sebelum keputusan dapat diambil.",
            },
            {
              pill: "Rawan",
              text: "Data hasil asesmen bersifat sensitif, tetapi banyak proses masih berjalan melalui berkas Excel atau folder bersama yang tidak terjaga.",
            },
            {
              pill: "Tidak konsisten",
              text: "Interpretasi hasil antarasesor dapat berbeda apabila tidak tersedia sistem skoring yang baku.",
            },
          ].map((item) => (
            <div key={item.pill} className={darkCard}>
              <span className="font-display-home mb-3 inline-flex w-fit rounded-md bg-[#C1272D]/45 px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#FFE8E2]">
                {item.pill}
              </span>
              <p className="text-sm leading-relaxed text-[#C9C6BE]">{item.text}</p>
            </div>
          ))}
        </div>
        </div>
      </Section>

      <Section id="tentang">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
          <div>
            <Eyebrow>Tentang Ruang Tes</Eyebrow>
            <Headline>
              Bukan sekadar platform survei. Ini adalah tempat untuk{" "}
              <Accent>instrumen asesmen yang terukur dan dapat diandalkan.</Accent>
            </Headline>
          </div>
          <Body>
            Ruang Tes dibangun untuk berbagai kebutuhan pengukuran: kemampuan kognitif, kepribadian,
            kompetensi kerja, minat dan bakat, hingga instrumen khusus milik organisasi Anda. Setiap
            instrumen diperlakukan dengan standar keamanan dan ketelitian yang setara dengan tes
            konvensional, dengan waktu pengerjaan yang lebih singkat.
          </Body>
        </div>
      </Section>

      <Section id="fondasi">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <div>
        <Eyebrow>Fondasi platform</Eyebrow>
        <Headline>
          Presisi, privasi, dan pertumbuhan adalah <Accent>tiga hal yang tidak dapat dikompromikan.</Accent>
        </Headline>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 lg:mt-0 lg:grid-cols-1">
          <Pillar
            icon={Target}
            title="Presisi"
            description="Skoring otomatis mengikuti kaidah pengukuran instrumen asli, bukan pembulatan yang kasar."
            tone={0}
          />
          <Pillar
            icon={ShieldCheck}
            title="Privasi"
            description="Enkripsi data peserta secara ujung ke ujung, akses berbasis peran, dan jejak audit pada setiap laporan yang dibuka."
            tone={1}
          />
          <Pillar
            icon={TrendingUp}
            title="Pertumbuhan"
            description="Hasil tes tersimpan sebagai riwayat, sehingga perkembangan individu dapat dibaca dari waktu ke waktu."
            tone={2}
          />
        </div>
        </div>
      </Section>

      <Section id="untuk-siapa">
        <div className="lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-12">
        <div>
        <Eyebrow>Untuk siapa</Eyebrow>
        <Headline>
          Satu platform, <Accent>empat kebutuhan.</Accent>
        </Headline>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-0">
          <Segment
            icon={Building2}
            title="HRD dan rekrutmen"
            description="Saring ribuan kandidat, kenali potensi kepemimpinan, dan tinjau kecocokan budaya kerja sebelum tahap wawancara."
            tone={0}
          />
          <Segment
            icon={GraduationCap}
            title="Sekolah dan universitas"
            description="Bantu siswa menentukan jurusan melalui tes minat dan bakat, penjurusan IPA/IPS, atau kesiapan karier mahasiswa tingkat akhir."
            tone={1}
          />
          <Segment
            icon={UserRound}
            title="Psikolog dan coach"
            description="Alihkan alat tes Anda ke bentuk digital. Berikan laporan PDF yang instan dan tersaji secara profesional kepada klien konseling atau coaching."
            tone={2}
          />
          <Segment
            icon={BookOpen}
            title="Guru privat dan konselor"
            description="Asesmen singkat untuk memahami gaya belajar atau kebutuhan setiap murid, guna mendukung proses pembelajaran."
            tone={3}
          />
        </div>
        </div>
      </Section>

      <Section id="cara-kerja">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <div>
        <Eyebrow>Cara kerja</Eyebrow>
        <Headline>
          Dari pengisian saldo hingga laporan, <Accent>semuanya dalam satu alur.</Accent>
        </Headline>
        </div>
        <div>
        <div className="mt-8 space-y-4 lg:mt-0">
          <FlowRow
            label="Admin / asesor"
            tone="ink"
            steps={["Isi saldo", "Pilih instrumen", "Kirim tautan kepada peserta", "Pantau progres secara waktu nyata"]}
          />
          <FlowRow label="Peserta" tone="red" steps={["Buka tautan", "Kerjakan tes", "Kirim jawaban", "Selesai"]} />
        </div>
        <p className="mt-6 max-w-[70ch] border-t border-[#E4E1D8] pt-4 text-sm leading-relaxed text-[#3A3A38]">
          Hasil yang tersedia: laporan PDF individual secara otomatis, rekap kelompok, dan skoring baku, tanpa input manual.
        </p>
        </div>
        </div>
      </Section>

      <Section id="instrumen">
        <div className="lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-12">
        <div>
        <Eyebrow>Pustaka instrumen</Eyebrow>
        <Headline>
          Dari tes kognitif hingga <Accent>kompetensi kerja, siap pakai maupun khusus.</Accent>
        </Headline>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-0 lg:grid-cols-2">
          <IconCard icon={Brain} label="Tes kognitif dan potensi akademik" />
          <IconCard icon={Smile} label="Tes kepribadian dan karakter" />
          <IconCard icon={Compass} label="Tes minat dan bakat" />
          <IconCard icon={Briefcase} label="Tes kompetensi kerja" />
          <IconCard icon={MessageSquare} label="Asesmen situasional (SJT)" />
          <IconCard icon={Settings2} label="Instrumen khusus milik organisasi Anda" />
        </div>
        </div>
      </Section>

      <Section id="identitas">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
        <div>
        <Eyebrow>Identitas Anda</Eyebrow>
        <Headline>
          Peserta melihat merek Anda, <Accent>bukan Ruang Tes.</Accent>
        </Headline>
        <Body>
          Logo, warna, dan nama pengirim email mengikuti identitas organisasi Anda, mulai dari undangan
          tes, tampilan soal, hingga laporan akhir. Nama sistem tidak ditonjolkan, agar perhatian tetap
          pada merek Anda.
        </Body>
        </div>
        <ul className="mt-6 max-w-[65ch] space-y-3 lg:mt-0 lg:max-w-none">
          {[
            "Logo dan warna organisasi pada setiap laporan",
            "Nama pengirim email sesuai merek Anda",
            "Ekspor PDF dan Excel dengan kop organisasi sendiri",
          ].map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-[#3A3A38]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C1272D]" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        </div>
      </Section>

      <Section id="mandiri">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <div className="lg:col-start-1 lg:row-start-1">
        <Eyebrow>Kendali di tangan Anda</Eyebrow>
        <Headline>
          Operasikan seluruh proses sendiri, <Accent>tanpa perlu menghubungi admin.</Accent>
        </Headline>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <StepCard index={1} icon={Building2} label="Daftarkan organisasi Anda" />
          <StepCard index={2} icon={Link2} label="Buat tautan sendiri" />
          <StepCard index={3} icon={Wallet} label="Isi saldo sendiri" />
          <StepCard index={4} icon={Download} label="Unduh hasil sendiri" />
        </div>
        <p className="font-display-home mt-6 max-w-[65ch] text-sm font-semibold leading-relaxed text-[#C1272D] lg:col-start-1 lg:row-start-2 lg:mt-6">
          Seluruh proses, dari pendaftaran hingga pengambilan hasil, dapat dilakukan secara mandiri.
        </p>
        </div>
      </Section>

      <Section id="integritas">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <div>
        <Eyebrow>Integritas asesmen</Eyebrow>
        <Headline>
          Hasil tes harus dapat dipercaya, <Accent>tidak hanya cepat.</Accent>
        </Headline>
        <Body>
          Kamera yang aktif sepanjang sesi, cuplikan berkala, dan verifikasi identitas di awal tes
          menjaga validitas hasil, terutama untuk tes berisiko tinggi seperti seleksi kerja atau uji
          kelayakan akademik.
        </Body>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 lg:mt-0 lg:grid-cols-1">
          <SecurityItem icon={Fingerprint} text="Verifikasi identitas sebelum mulai" />
          <SecurityItem icon={Camera} text="Kamera aktif selama sesi berlangsung" />
          <SecurityItem icon={ShieldCheck} text="Cuplikan otomatis tersimpan untuk keperluan audit" />
        </div>
        </div>
      </Section>

      <Section id="privasi" dark>
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
        <div>
        <Eyebrow dark>Perlindungan data</Eyebrow>
        <Headline dark>
          Data hasil asesmen bersifat pribadi, dan <Accent dark>kami memperlakukannya demikian.</Accent>
        </Headline>
        <Body dark>
          Setiap hasil tes dienkripsi, akses dibatasi berdasarkan peran, dan hanya pihak yang berwenang
          yang dapat membuka laporan lengkap. Retensi data dapat diatur sesuai kebijakan organisasi Anda,
          sejalan dengan prinsip perlindungan data pribadi yang berlaku di Indonesia.
        </Body>
        </div>
        <ul className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:mt-0 lg:flex-col">
          <Badge icon={Lock} label="Enkripsi ujung ke ujung" />
          <Badge icon={ShieldCheck} label="Kontrol akses berbasis peran" />
          <Badge icon={History} label="Kebijakan retensi data yang dapat diatur" />
        </ul>
        </div>
      </Section>

      <Section id="konsultasi">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
        <div>
        <Eyebrow>Mulai dengan konsultasi</Eyebrow>
        <Headline>
          Konsultasikan lebih dulu, <Accent>tiga sesi gratis sebelum Anda memutuskan.</Accent>
        </Headline>
        <Body>
          Apabila Anda belum yakin instrumen atau paket mana yang paling sesuai, tim kami siap membantu
          melalui tiga sesi konsultasi gratis. Kebutuhan dapat disesuaikan dengan kemampuan organisasi Anda.
        </Body>
        </div>
        <div className="lg:flex lg:flex-col lg:items-start">
        <ul className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:mt-0 lg:flex-col">
          <Badge icon={MessageCircle} label="3 kali konsultasi gratis" />
          <Badge icon={Sparkles} label="Kebutuhan disesuaikan dengan kemampuan" />
        </ul>
        <div className="mt-8">
          <a href={consultHref} className={primaryBtn} target="_blank" rel="noopener noreferrer">
            Konsultasi Gratis
          </a>
        </div>
        </div>
        </div>
      </Section>

      <Section
        id="mulai"
        dark
        center
        watermark="#C1272D"
        footer={<HomeFooter />}
      >
        <Headline as="h2" dark center>
          Siap menata proses asesmen Anda? <Accent dark>Mulai sekarang, gratis.</Accent>
        </Headline>
        <Body dark center>
          Ratusan perusahaan dan institusi pendidikan telah mempercayakan asesmen psikologinya kepada Ruang Tes.
        </Body>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Link href={ADMIN_SIGNUP_HREF} className={primaryBtn}>
            Buat Akun Admin
          </Link>
          <a href={consultHref} className={ghostDarkBtn} target="_blank" rel="noopener noreferrer">
            Konsultasi Gratis
          </a>
        </div>
        <p className="font-display-home mt-10 text-xs tracking-wide text-[#C9C6BE] lg:mt-5">
          ruangtes.theaim.id, bagian dari ekosistem theaim.id
        </p>
      </Section>
    </>
  );
}

const PILLAR_TONES = [
  { bg: "bg-[#FCE9DA]", fg: "text-[#B8780F]" },
  { bg: "bg-[#FBE0DE]", fg: "text-[#8F1519]" },
  { bg: "bg-[#EFEDE6]", fg: "text-[#3A3A38]" },
] as const;

function Pillar({
  icon: Icon,
  title,
  description,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  tone: 0 | 1 | 2;
}) {
  const colors = PILLAR_TONES[tone];
  return (
    <article className={lightCard}>
      <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-lg ${colors.bg} ${colors.fg}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-[#1C1C1C]">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#3A3A38]">{description}</p>
    </article>
  );
}

const SEGMENT_BORDERS = ["border-[#C1272D]", "border-[#F5A623]", "border-[#1C1C1C]", "border-[#6B6B68]"] as const;

function Segment({
  icon: Icon,
  title,
  description,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  tone: 0 | 1 | 2 | 3;
}) {
  return (
    <article className={`${lightCard} border-t-4 ${SEGMENT_BORDERS[tone]}`}>
      <Icon className="mb-3 h-6 w-6 text-[#1C1C1C]" aria-hidden="true" />
      <h3 className="text-base font-bold text-[#1C1C1C]">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#3A3A38]">{description}</p>
    </article>
  );
}

function FlowRow({ label, steps, tone }: { label: string; steps: string[]; tone: "ink" | "red" }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <span
        className={`font-display-home inline-flex min-h-8 w-fit items-center rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide text-white ${
          tone === "ink" ? "bg-[#1C1C1C]" : "bg-[#C1272D]"
        }`}
      >
        {label}
      </span>
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((step, index) => (
          <li key={step} className="flex items-center gap-2">
            <span className="inline-flex min-h-9 items-center rounded-lg border border-[#E4E1D8] bg-white px-3 py-1.5 text-sm text-[#3A3A38]">
              {step}
            </span>
            {index < steps.length - 1 ? (
              <span className="text-sm text-[#6B6B68]" aria-hidden="true">
                →
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

function IconCard({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <article className={lightCard}>
      <Icon className="mb-3 h-5 w-5 text-[#C1272D]" aria-hidden="true" />
      <h3 className="text-sm font-semibold leading-snug text-[#1C1C1C]">{label}</h3>
    </article>
  );
}

function StepCard({ index, icon: Icon, label }: { index: number; icon: LucideIcon; label: string }) {
  return (
    <article className={lightCard}>
      <span className="font-display-home mb-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#C1272D] text-xs font-bold text-white">
        {index}
      </span>
      <Icon className="mb-3 h-5 w-5 text-[#8F1519]" aria-hidden="true" />
      <h3 className="text-sm font-semibold leading-snug text-[#1C1C1C]">{label}</h3>
    </article>
  );
}

function SecurityItem({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="flex h-full items-start gap-3 rounded-xl border border-[#E4E1D8] bg-white p-5 shadow-sm">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#C1272D]" aria-hidden="true" />
      <p className="text-sm leading-relaxed text-[#3A3A38]">{text}</p>
    </div>
  );
}

function Badge({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <li className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#FCE9DA] px-4 py-2">
      <Icon className="h-4 w-4 shrink-0 text-[#8F1519]" aria-hidden="true" />
      <span className="font-display-home text-sm font-semibold text-[#1C1C1C]">{label}</span>
    </li>
  );
}
