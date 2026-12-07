"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HOME_SLIDES, homeSlideIndex } from "@/lib/home-slides";

const DESKTOP_QUERY = "(min-width: 1024px)";
const WHEEL_LOCK_MS = 680;

function isDesktopViewport() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

export function HomeDeck({ children }: { children: ReactNode }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const lockRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [desktop, setDesktop] = useState(false);
  const total = HOME_SLIDES.length;

  const applySlide = useCallback((nextIndex: number, updateHash: boolean) => {
    const clamped = Math.max(0, Math.min(total - 1, nextIndex));
    indexRef.current = clamped;
    setIndex(clamped);

    const viewport = viewportRef.current;
    const track = trackRef.current;
    const wide = isDesktopViewport();
    if (viewport && track) {
      const width = viewport.clientWidth;
      viewport.style.setProperty("--home-slide-w", `${width}px`);
      track.style.transform = wide ? `translate3d(${-clamped * width}px, 0, 0)` : "none";
      viewport.querySelectorAll<HTMLElement>(".home-slide").forEach((slide, slideIndex) => {
        if (!wide || slideIndex === clamped) slide.removeAttribute("inert");
        else slide.setAttribute("inert", "");
      });
    }

    if (updateHash && wide) {
      const id = HOME_SLIDES[clamped].id;
      const hash = `#${id}`;
      if (window.location.hash !== hash) {
        history.pushState(null, "", hash);
      }
    }
    if (wide) {
      if (viewport) {
        viewport.scrollLeft = 0;
        viewport.scrollTop = 0;
      }
      window.scrollTo(0, 0);
    }
  }, [total]);

  const go = useCallback((delta: number) => {
    if (!isDesktopViewport() || lockRef.current) return;
    const next = indexRef.current + delta;
    if (next < 0 || next > total - 1) return;
    lockRef.current = true;
    applySlide(next, true);
    window.setTimeout(() => {
      lockRef.current = false;
    }, WHEEL_LOCK_MS);
  }, [applySlide, total]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const sync = () => {
      const wide = isDesktopViewport();
      setDesktop(wide);
      applySlide(wide ? indexRef.current : indexRef.current, false);
    };

    const fromHash = homeSlideIndex(window.location.hash.replace("#", ""));
    if (fromHash >= 0 && isDesktopViewport()) {
      indexRef.current = fromHash;
    }
    sync();

    const observer = new ResizeObserver(sync);
    observer.observe(viewport);
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, [applySlide]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isDesktopViewport()) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        go(1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        go(-1);
      }
    }

    let accum = 0;
    let resetTimer = 0;
    function onWheel(event: WheelEvent) {
      if (!isDesktopViewport()) return;
      const dominant = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(dominant) < 2) return;
      event.preventDefault();
      accum += dominant;
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        accum = 0;
      }, 180);
      if (lockRef.current || Math.abs(accum) < 36) return;
      const direction = accum > 0 ? 1 : -1;
      accum = 0;
      go(direction);
    }

    function onClick(event: MouseEvent) {
      if (!isDesktopViewport()) return;
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href?.startsWith("#")) return;
      const slideIndex = homeSlideIndex(href.slice(1));
      if (slideIndex < 0) return;
      event.preventDefault();
      lockRef.current = false;
      applySlide(slideIndex, true);
    }

    function onPopState() {
      const slideIndex = homeSlideIndex(window.location.hash.slice(1));
      applySlide(slideIndex >= 0 ? slideIndex : 0, false);
    }

    function onHashChange() {
      if (!isDesktopViewport()) return;
      const slideIndex = homeSlideIndex(window.location.hash.slice(1));
      if (slideIndex >= 0) applySlide(slideIndex, false);
      const viewport = viewportRef.current;
      if (viewport) {
        viewport.scrollLeft = 0;
        viewport.scrollTop = 0;
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("hashchange", onHashChange);
      window.clearTimeout(resetTimer);
    };
  }, [applySlide, go]);

  const progress = ((index + 1) / total) * 100;

  return (
    <div ref={viewportRef} className="home-viewport relative">
      <div
        className="pointer-events-none absolute top-0 right-0 left-0 z-30 hidden h-[3px] bg-[#E4E1D8] lg:block"
        aria-hidden="true"
      >
        <div className="h-full bg-[#C1272D] motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>

      <div ref={trackRef} className="home-track">
        {children}
      </div>

      <p className="sr-only" aria-live="polite">
        {desktop ? `${HOME_SLIDES[index].label}, slide ${index + 1} dari ${total}` : ""}
      </p>

      <button
        type="button"
        aria-label="Slide sebelumnya"
        disabled={!desktop || index === 0}
        onClick={() => go(-1)}
        className="absolute top-1/2 left-3 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E1D8] bg-white/90 text-[#1C1C1C] shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1272D] disabled:pointer-events-none disabled:opacity-30 lg:flex"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Slide berikutnya"
        disabled={!desktop || index === total - 1}
        onClick={() => go(1)}
        className="absolute top-1/2 right-3 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E1D8] bg-white/90 text-[#1C1C1C] shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1272D] disabled:pointer-events-none disabled:opacity-30 lg:flex"
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="absolute bottom-3 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-3 rounded-full border border-[#E4E1D8] bg-[#FAF8F5]/95 px-3 py-2 shadow-sm lg:flex">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih slide">
          {HOME_SLIDES.map((slide, slideIndex) => {
            const selected = slideIndex === index;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-label={slide.label}
                aria-selected={selected}
                onClick={() => {
                  lockRef.current = false;
                  applySlide(slideIndex, true);
                }}
                className={`h-2.5 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1272D] ${
                  selected ? "w-6 bg-[#C1272D]" : "w-2.5 bg-[#1C1C1C]/25 hover:bg-[#1C1C1C]/50"
                }`}
              />
            );
          })}
        </div>
        <span className="font-display-home text-[11px] font-semibold tracking-wide text-[#6B6B68]">
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

