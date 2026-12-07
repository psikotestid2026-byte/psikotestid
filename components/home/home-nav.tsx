"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { HR_PORTAL_HREF, PARTICIPANT_LOGIN_HREF } from "@/lib/site-config";

const NAV_LINKS = [
  { href: "#tentang", label: "Tentang" },
  { href: "#untuk-siapa", label: "Untuk siapa" },
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#instrumen", label: "Instrumen" },
  { href: "#konsultasi", label: "Konsultasi" },
] as const;

export function HomeNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountMenuId = useId();
  const mobileMenuId = useId();

  useEffect(() => {
    if (!menuOpen && !accountOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setAccountOpen(false);
      }
    }

    function onPointerDown(event: MouseEvent) {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [menuOpen, accountOpen]);

  function closeAll() {
    setMenuOpen(false);
    setAccountOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E1D8] bg-[#FAF8F5]/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <a href="#beranda" className="flex min-h-11 min-w-0 items-center gap-2" onClick={closeAll}>
          <Image
            src="/brand/theaim-icon.png"
            alt=""
            width={300}
            height={131}
            className="h-6 w-auto object-contain"
            style={{ width: "auto", height: "1.5rem" }}
          />
          <span className="font-display-home text-lg font-extrabold tracking-tight text-[#1C1C1C]">
            ruang<span className="text-[#C1272D]">tes</span>
          </span>
        </a>

        <nav aria-label="Bagian halaman" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#3A3A38] transition-colors hover:text-[#C1272D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C1272D]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block" ref={accountRef}>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[9px] bg-[#C1272D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#8F1519] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1272D]"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-controls={accountMenuId}
              onClick={() => setAccountOpen((open) => !open)}
            >
              Masuk
              <ChevronDown className={`h-4 w-4 transition-transform ${accountOpen ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {accountOpen ? (
              <div
                id={accountMenuId}
                role="menu"
                className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-[#E4E1D8] bg-white p-1.5 shadow-sm"
              >
                <Link
                  role="menuitem"
                  href={HR_PORTAL_HREF}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C1C1C] hover:bg-[#FAF8F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C1272D]"
                  onClick={closeAll}
                >
                  Masuk HR/Admin
                </Link>
                <Link
                  role="menuitem"
                  href={PARTICIPANT_LOGIN_HREF}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C1C1C] hover:bg-[#FAF8F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C1272D]"
                  onClick={closeAll}
                >
                  Masuk Peserta
                </Link>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[9px] border border-[#E4E1D8] bg-white text-[#1C1C1C] lg:hidden"
            aria-expanded={menuOpen}
            aria-controls={mobileMenuId}
            onClick={() => {
              setAccountOpen(false);
              setMenuOpen((open) => !open);
            }}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span className="sr-only">{menuOpen ? "Tutup menu" : "Buka menu"}</span>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id={mobileMenuId}
          aria-label="Bagian halaman"
          className="border-t border-[#E4E1D8] bg-[#FAF8F5] px-5 py-3 lg:hidden"
        >
          <ul className="mx-auto flex w-full max-w-6xl flex-col">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="flex min-h-11 items-center text-sm font-medium text-[#1C1C1C]"
                  onClick={closeAll}
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="mt-2 grid gap-2 sm:hidden">
              <Link
                href={HR_PORTAL_HREF}
                className="inline-flex min-h-11 items-center justify-center rounded-[9px] bg-[#C1272D] px-4 text-sm font-semibold text-white"
                onClick={closeAll}
              >
                Masuk HR/Admin
              </Link>
              <Link
                href={PARTICIPANT_LOGIN_HREF}
                className="inline-flex min-h-11 items-center justify-center rounded-[9px] border border-[#E4E1D8] bg-white px-4 text-sm font-semibold text-[#1C1C1C]"
                onClick={closeAll}
              >
                Masuk Peserta
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
