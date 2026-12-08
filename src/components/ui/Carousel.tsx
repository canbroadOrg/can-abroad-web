"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface CarouselProps {
  children: ReactNode;
  /** Tailwind classes controlling slide width, e.g. "basis-full md:basis-1/2 lg:basis-1/3". */
  itemClassName?: string;
  /** Autoplay interval in ms. Disabled when omitted or when reduced motion is preferred. */
  autoplayMs?: number;
  label: string;
  tone?: "light" | "dark";
  className?: string;
  showDots?: boolean;
}

/**
 * Dependency-free carousel: CSS scroll-snap track + arrow buttons + dots + optional autoplay
 * (pauses on hover/focus). Works with touch, trackpad and keyboard (arrow buttons are focusable).
 */
export function Carousel({
  children,
  itemClassName = "basis-full md:basis-1/2 lg:basis-1/3",
  autoplayMs,
  label,
  tone = "dark",
  className,
  showDots = true,
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const [active, setActive] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const items = Children.toArray(children);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const slides = Array.from(track.children) as HTMLElement[];
    let nearest = 0;
    let best = Infinity;
    slides.forEach((slide, i) => {
      const d = Math.abs(slide.offsetLeft - track.offsetLeft - track.scrollLeft);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    setActive(nearest);
    setCanPrev(track.scrollLeft > 4);
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
  }, []);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const slide = track.children[index] as HTMLElement | undefined;
    if (!slide) return;
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      const track = trackRef.current;
      if (!track) return;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      if (dir === 1 && atEnd) return goTo(0);
      if (dir === -1 && track.scrollLeft <= 4) return goTo(items.length - 1);
      const slide = track.children[0] as HTMLElement | undefined;
      const w = slide ? slide.getBoundingClientRect().width : track.clientWidth;
      track.scrollBy({ left: dir * w, behavior: "smooth" });
    },
    [goTo, items.length],
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const raf = requestAnimationFrame(measure);
    track.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      track.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  useEffect(() => {
    if (!autoplayMs) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (!pausedRef.current && !document.hidden) step(1);
    }, autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplayMs, step]);

  const arrow = cn(
    "flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 disabled:opacity-40 md:h-14 md:w-14",
    tone === "dark"
      ? "border-navy bg-white text-navy hover:bg-navy hover:text-white"
      : "border-white/60 bg-transparent text-white hover:bg-white hover:text-navy-deep",
  );

  return (
    <div
      className={cn("relative", className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => (pausedRef.current = true)}
      onMouseLeave={() => (pausedRef.current = false)}
      onFocusCapture={() => (pausedRef.current = true)}
      onBlurCapture={() => (pausedRef.current = false)}
    >
      <div
        ref={trackRef}
        className="no-scrollbar -mx-3 flex snap-x snap-mandatory overflow-x-auto scroll-smooth px-0 py-2"
      >
        {items.map((item, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
            className={cn("shrink-0 snap-start px-3", itemClassName)}
          >
            {item}
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        {showDots ? (
          <div className="flex items-center gap-1" role="tablist" aria-label={`${label} slides`}>
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => goTo(i)}
                className="flex min-h-11 min-w-7 items-center justify-center px-1"
              >
                <span
                  className={cn(
                    "block h-2.5 rounded-full transition-all duration-300",
                    i === active
                      ? cn("w-8", tone === "dark" ? "bg-navy" : "bg-white")
                      : cn("w-2.5", tone === "dark" ? "bg-navy/25" : "bg-white/40"),
                  )}
                />
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <div className="flex gap-3">
          <button type="button" className={arrow} onClick={() => step(-1)} aria-label="Previous slide" disabled={!canPrev && items.length < 2}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" className={arrow} onClick={() => step(1)} aria-label="Next slide" disabled={!canNext && items.length < 2}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
