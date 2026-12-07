import Image from "next/image";
import Link from "next/link";
import {
  ADMIN_SIGNUP_HREF,
  consultWhatsAppHref,
  HR_PORTAL_HREF,
  PARTICIPANT_LOGIN_HREF,
} from "@/lib/site-config";

const EXPLORE_LINKS = [
  { href: "#beranda", label: "Beranda" },
  { href: "#statistik", label: "Statistik" },
  { href: "#tantangan", label: "Tantangan" },
  { href: "#tentang", label: "Tentang" },
  { href: "#fondasi", label: "Fondasi" },
  { href: "#untuk-siapa", label: "Untuk siapa" },
  { href: "#cara-kerja", label: "Cara kerja" },
] as const;

const MORE_LINKS = [
  { href: "#instrumen", label: "Instrumen" },
  { href: "#identitas", label: "Identitas" },
  { href: "#mandiri", label: "Kemandirian" },
  { href: "#integritas", label: "Integritas" },
  { href: "#privasi", label: "Privasi" },
  { href: "#konsultasi", label: "Konsultasi" },
  { href: "#mulai", label: "Mulai" },
] as const;

const linkClass =
  "inline-flex min-h-11 items-center text-sm text-[#C9C6BE] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5A623] sm:min-h-0 sm:py-1";

export function HomeFooter() {
  return (
    <footer className="bg-[#1C1C1C] text-[#C9C6BE] lg:shrink-0 lg:border-t lg:border-white/10 lg:pb-12">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 lg:max-w-[1180px] lg:grid-cols-4 lg:gap-6 lg:px-16 lg:py-4">
        <div className="lg:col-span-1">
          <div className="inline-flex rounded-lg bg-white px-3 py-2">
            <Image
              src="/brand/theaim-logo-full-color.png"
              alt="TheAIM"
              width={791}
              height={484}
              className="h-10 w-auto"
              style={{ width: "auto", height: "2.5rem" }}
            />
          </div>
          <p className="font-display-home mt-4 text-sm font-semibold text-[#F5F3EE]">
            Arah. Tumbuh. Berdampak.
          </p>
          <p className="mt-2 max-w-[36ch] text-sm leading-relaxed">
            Platform asesmen psikologi untuk HR, sekolah, dan organisasi.
          </p>
        </div>

        <div>
          <p className="font-display-home text-sm font-semibold text-white">Jelajahi</p>
          <ul className="mt-3">
            {EXPLORE_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-display-home text-sm font-semibold text-white">Bagian lain</p>
          <ul className="mt-3">
            {MORE_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-display-home text-sm font-semibold text-white">Masuk</p>
          <ul className="mt-3">
            <li>
              <Link href={HR_PORTAL_HREF} className={linkClass}>
                Masuk HR/Admin
              </Link>
            </li>
            <li>
              <Link href={PARTICIPANT_LOGIN_HREF} className={linkClass}>
                Masuk Peserta
              </Link>
            </li>
            <li>
              <Link href={ADMIN_SIGNUP_HREF} className={linkClass}>
                Buat Akun Admin
              </Link>
            </li>
            <li>
              <a
                href={consultWhatsAppHref()}
                className={linkClass}
                target="_blank"
                rel="noopener noreferrer"
              >
                Konsultasi Gratis
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto w-full max-w-6xl px-5 py-5 text-sm text-[#C9C6BE] sm:px-8 lg:max-w-[1180px] lg:px-16 lg:py-2">
          © 2026 TheAIM
        </p>
      </div>
    </footer>
  );
}
