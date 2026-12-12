"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { getOptimizedImageSrc, isCloudinaryUrl } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";
import type { AcceptedStudent, Testimonial } from "@/types";

interface AcceptedStudentsCarouselProps {
  acceptedStudents: AcceptedStudent[];
  testimonials: Testimonial[];
  ctaLabel: string;
  ctaHref: string;
}

interface NormalizedStudentCard {
  key: string;
  eyebrowLabel: string;
  primaryHeading: string;
  studentName: string;
  secondaryCopy: string;
  photoSrc: string;
  photoAlt: string;
  photoPosition: string;
  isQuote?: boolean;
}

function normalizeCards(
  acceptedStudents: AcceptedStudent[],
  testimonials: Testimonial[],
): { cards: NormalizedStudentCard[]; isFallback: boolean } {
  if (acceptedStudents.length > 0) {
    return {
      isFallback: false,
      cards: acceptedStudents.map((s) => ({
        key: `accepted-${s.id}`,
        eyebrowLabel: "Accepted to",
        primaryHeading: s.universityName,
        studentName: s.studentName,
        secondaryCopy: s.courseName,
        photoSrc: s.photo.src,
        photoAlt: s.photo.alt || `Portrait of ${s.studentName}`,
        photoPosition: s.photoPosition || "50% 20%",
      })),
    };
  }

  return {
    isFallback: true,
    cards: testimonials.map((t) => {
      const verifiedPlacement = [t.universityLabel, t.destinationLabel]
        .filter(Boolean)
        .join(" · ");
      return {
        key: `testimonial-${t.id}`,
        eyebrowLabel: t.universityLabel ? "Accepted to" : "Student Voice",
        primaryHeading: verifiedPlacement || "CANBROAD Student Story",
        studentName: t.name,
        secondaryCopy: t.quote,
        photoSrc: t.photo.src,
        photoAlt: t.photo.alt || `Portrait of ${t.name}`,
        photoPosition: t.photoPosition || "50% 20%",
        isQuote: !t.universityLabel,
      };
    }),
  };
}

export function AcceptedStudentsCarousel({
  acceptedStudents,
  testimonials,
  ctaLabel,
  ctaHref,
}: AcceptedStudentsCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canOverflow, setCanOverflow] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  const { cards, isFallback } = useMemo(
    () => normalizeCards(acceptedStudents, testimonials),
    [acceptedStudents, testimonials],
  );

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const nextOverflow = track.scrollWidth > track.clientWidth + 4;
    setCanOverflow((prev) => (prev === nextOverflow ? prev : nextOverflow));

    const children = Array.from(track.children) as HTMLElement[];
    let nearest = 0;
    let best = Infinity;
    children.forEach((child, idx) => {
      const dist = Math.abs(child.offsetLeft - track.scrollLeft);
      if (dist < best) {
        best = dist;
        nearest = idx;
      }
    });
    setActiveIndex((prev) => (prev === nearest ? prev : nearest));
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let raf = requestAnimationFrame(measure);
    const scheduleMeasure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    track.addEventListener("scroll", scheduleMeasure, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(scheduleMeasure);
      ro.observe(track);
    } else {
      window.addEventListener("resize", scheduleMeasure);
    }

    return () => {
      cancelAnimationFrame(raf);
      track.removeEventListener("scroll", scheduleMeasure);
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", scheduleMeasure);
    };
  }, [measure, cards.length]);

  const step = useCallback((dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 4) return;

    const first = track.children[0] as HTMLElement;
    const second = track.children[1] as HTMLElement | undefined;
    const stepDistance = second
      ? second.offsetLeft - first.offsetLeft
      : first.getBoundingClientRect().width;

    if (dir === 1 && track.scrollLeft >= maxScroll - 8) {
      track.scrollTo({ left: 0, behavior });
      return;
    }

    if (dir === -1 && track.scrollLeft <= 8) {
      track.scrollTo({ left: maxScroll, behavior });
      return;
    }

    track.scrollBy({ left: dir * stepDistance, behavior });
  }, []);

  if (cards.length === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={
        isFallback
          ? "CANBROAD verified student voices"
          : "Students accepted to global universities"
      }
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
      className="focus:outline-none"
    >
      <div
        ref={trackRef}
        className={cn(
          "no-scrollbar -mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 py-2 lg:gap-6",
          !canOverflow && "justify-center",
        )}
      >
        {cards.map((card, index) => (
          <article
            key={card.key}
            className="group basis-full shrink-0 snap-start sm:basis-[calc((100%-1.25rem)/2)] lg:basis-[calc((100%-4.5rem)/4)]"
          >
            <div
              className={cn(
                "flex h-full flex-col overflow-hidden rounded-2xl shadow-[0_18px_42px_rgba(8,14,58,0.3)] ring-1 ring-white/85 transition-transform duration-300 group-hover:-translate-y-1",
                index % 2 === 0 ? "bg-white" : "bg-[#f2f5fc]",
              )}
            >
              {/* Top: Italic serif eyebrow + University / Verified label */}
              <div className="px-4 py-5 text-center md:py-6">
                <span className="font-accent block text-[18px] font-semibold italic text-muted md:text-[21px]">
                  {card.eyebrowLabel}
                </span>
                <h3 className="mt-1 flex min-h-[2.75rem] items-center justify-center !text-[16px] !leading-snug !font-normal text-navy-ink md:!text-[19px]">
                  <span className="line-clamp-2">{card.primaryHeading}</span>
                </h3>
              </div>

              {/* Thin CANBROAD red divider spanning full card width */}
              <div aria-hidden="true" className="bg-brand-red h-[3px] w-full shrink-0" />

              {/* Prominent Student Portrait */}
              <div className="relative h-64 w-full shrink-0 overflow-hidden bg-soft">
                <Image
                  src={getOptimizedImageSrc(card.photoSrc, "avatar")}
                  alt={card.photoAlt}
                  fill
                  unoptimized={isCloudinaryUrl(card.photoSrc)}
                  sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 24vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  style={{ objectPosition: card.photoPosition }}
                />
              </div>

              {/* Bottom: Student Name + Course or Verified Story Excerpt */}
              <div className="flex flex-1 flex-col justify-center px-4 pt-6 pb-7 text-center">
                <h4 className="!text-[19px] !leading-snug !font-medium text-navy-deep md:!text-[21px]">
                  {card.studentName}
                </h4>
                <p
                  className={cn(
                    "mt-1.5 leading-snug text-body/80",
                    card.isQuote ? "line-clamp-2 text-sm italic" : "line-clamp-2 text-[15px] md:text-[16px]",
                  )}
                >
                  {card.isQuote ? `“${card.secondaryCopy}”` : card.secondaryCopy}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Carousel controls + link to /success-stories matching bottom-right arrow layout */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ButtonLink href={ctaHref} variant="outline-light" size="md">
            {ctaLabel}
          </ButtonLink>
          <span className="sr-only" aria-live="polite">
            Showing card {activeIndex + 1} of {cards.length}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2.5">
          <button
            type="button"
            disabled={!canOverflow}
            onClick={() => step(-1)}
            aria-label="Previous student card"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-navy-deep shadow-[0_10px_24px_rgba(8,14,58,0.28)] transition hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-45 sm:h-12 sm:w-12"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canOverflow}
            onClick={() => step(1)}
            aria-label="Next student card"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-navy-deep shadow-[0_10px_24px_rgba(8,14,58,0.28)] transition hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-45 sm:h-12 sm:w-12"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
