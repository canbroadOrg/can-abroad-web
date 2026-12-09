import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Destination } from "@/types";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";

interface DestinationCardProps {
  destination: Destination;
  className?: string;
}

/**
 * Rounded 40px destination card matching the reference proportions, with a floating glassmorphic
 * bottom label pill and subtle zoom on hover.
 */
export function DestinationCard({ destination, className }: DestinationCardProps) {
  return (
    <Link
      href={`/destinations/${destination.slug}`}
      className={cn(
        "group relative block h-64 w-full overflow-hidden rounded-[2.25rem] bg-soft shadow-card transition-shadow duration-300 hover:shadow-lift md:h-[18.75rem] md:rounded-[2.5rem]",
        className,
      )}
    >
      <Image
        src={getOptimizedImageSrc(destination.image.src, "card")}
        alt={destination.image.alt}
        fill
        sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-navy-ink/50 via-transparent to-transparent transition-opacity duration-300 group-hover:from-navy-ink/60"
      />
      <div className="absolute bottom-4 left-1/2 flex w-[88%] -translate-x-1/2 items-center justify-between gap-2 rounded-3xl bg-white/95 px-5 py-3.5 shadow-md backdrop-blur-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:bg-white md:py-5">
        <span className="font-sans text-lg font-normal tracking-wide text-navy-deep md:text-xl">
          {destination.name}
        </span>
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-navy transition-colors duration-300 group-hover:bg-brand-red group-hover:text-white"
        >
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
