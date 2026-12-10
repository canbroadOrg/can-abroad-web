import Image from "next/image";
import { Calendar } from "lucide-react";
import type { Destination } from "@/types";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { ButtonLink } from "@/components/ui/Button";

interface IntakeCardProps {
  destination: Destination;
  seasons: string;
  /** "home" = minimal homepage presentation (no badge/icon, left-aligned text). */
  variant?: "default" | "home";
}

/**
 * Upcoming Intake card matching the reference: cover photo, country name, intake seasons,
 * and dual equal-width actions ("Know More" + "Check Availability").
 */
export function IntakeCard({ destination, seasons, variant = "default" }: IntakeCardProps) {
  const home = variant === "home";
  return (
    <article className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative h-48 overflow-hidden bg-soft md:h-56">
        <Image
          src={getOptimizedImageSrc(destination.image.src, "card")}
          alt={destination.image.alt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-navy-ink/10" />
        {!home && (
          <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-navy-deep backdrop-blur-sm">
            Indicative Intake
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 md:p-6">
        <h3 className="!text-2xl !font-normal text-navy-deep">{destination.name}</h3>
        <p className="mt-1.5 mb-5 flex items-center gap-2 text-base font-light text-muted md:text-lg">
          {!home && <Calendar className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />}
          <span>{seasons}</span>
        </p>

        <div className="mt-auto grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2 sm:gap-3">
          <ButtonLink
            href={`/destinations/${destination.slug}`}
            variant="primary"
            size="sm"
            className="w-full !px-2.5 !text-sm sm:!px-3 sm:!text-[0.95rem]"
          >
            Know More
          </ButtonLink>
          <ButtonLink
            href={`/contact?destination=${encodeURIComponent(destination.name)}#enquiry`}
            variant="accent"
            size="sm"
            className="w-full !px-2.5 !text-sm sm:!px-3 sm:!text-[0.95rem]"
          >
            Check Availability
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
