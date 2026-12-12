"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SnapCarouselProps {
  children: ReactNode;
  /** Accessible name of the carousel region. */
  label: string;
  /** Tailwind width classes for each slide, e.g. "basis-full sm:basis-1/2 lg:basis-1/4". */
  itemClassName: string;
  /** Optional "View All" style control rendered beside the arrows. */
  viewAll?: ReactNode;
  /** "end": [viewAll][prev][next] right-aligned. "center": [prev][viewAll][next] centred. */
  controls?: "end" | "center";
  /** Surface the carousel sits on – picks readable arrow button colours. */
  surface?: "light" | "dark";
  className?: string;
}

/**
 * Dependency-free carousel: native CSS scroll-snap track (touch / trackpad swipe for free),
 * Previous/Next buttons that wrap around, and Arrow-key support on the focused region.
 * Slides are separated with padding (not gap) so percentage widths stay exact.
 */
export function SnapCarousel({
  children,
  label,
  itemClassName,
  viewAll,
  controls = "end",
  surface = "light",
  className,
}: SnapCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canOverflow, setCanOverflow] = useState(false);
  const slides = Children.toArray(children);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const nextOverflow = track.scrollWidth > track.clientWidth + 4;
    setCanOverflow((prev) => (prev === nextOverflow ? prev : nextOverflow));
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const raf = requestAnimationFrame(measure);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(track);
    } else {
      window.addEventListener("resize", measure);
    }
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", measure);
    };
  }, [measure, slides.length]);

  const step = useCallback((dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 4) return;

    const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

    const first = track.children[0] as HTMLElement;
    const second = track.children[1] as HTMLElement | undefined;
    const distance = second ? second.offsetLeft - first.offsetLeft : first.getBoundingClientRect().width;

    if (dir === 1 && track.scrollLeft >= maxScroll - 8) {
      track.scrollTo({ left: 0, behavior });
    } else if (dir === -1 && track.scrollLeft <= 8) {
      track.scrollTo({ left: maxScroll, behavior });
    } else {
      track.scrollBy({ left: dir * distance, behavior });
    }
  }, []);

  if (slides.length === 0) return null;

  const buttonClass = cn(
    "inline-flex h-11 w-11 items-center justify-center rounded-xl shadow-md transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-45 sm:h-12 sm:w-12",
    surface === "dark"
      ? "bg-white text-navy-deep hover:bg-soft focus-visible:outline-white"
      : "bg-navy-deep text-white hover:bg-navy focus-visible:outline-navy-deep",
  );

  const prev = (
    <button
      type="button"
      disabled={!canOverflow}
      onClick={() => step(-1)}
      aria-label={`Previous – ${label}`}
      className={buttonClass}
    >
      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
  const next = (
    <button
      type="button"
      disabled={!canOverflow}
      onClick={() => step(1)}
      aria-label={`Next – ${label}`}
      className={buttonClass}
    >
      <ChevronRight className="h-5 w-5" aria-hidden="true" />
    </button>
  );

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          step(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          step(1);
        }
      }}
      className={cn("rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-red", className)}
    >
      <div
        ref={trackRef}
        className={cn(
          "no-scrollbar -mx-2.5 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-0 py-3",
          !canOverflow && "justify-center",
        )}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            className={cn("flex shrink-0 snap-start flex-col px-2.5", itemClassName)}
          >
            {slide}
          </div>
        ))}
      </div>

      {(canOverflow || viewAll) && (
        <div
          className={cn(
            "mt-6 flex items-center gap-3",
            controls === "center" ? "justify-center" : "justify-end",
          )}
        >
          {controls === "center" ? (
            <>
              {canOverflow && prev}
              {viewAll}
              {canOverflow && next}
            </>
          ) : (
            <>
              {viewAll}
              {canOverflow && prev}
              {canOverflow && next}
            </>
          )}
        </div>
      )}
    </div>
  );
}
