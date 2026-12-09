import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/types";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";

interface ServiceCardProps {
  service: Service;
  index: number;
  variant?: "compact" | "detailed";
  className?: string;
}

export function ServiceCard({ service, index, variant = "compact", className }: ServiceCardProps) {
  const stepLabel = String(index + 1).padStart(2, "0");

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border-2 border-navy/15 bg-surface shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-navy/40 hover:shadow-lift",
        className,
      )}
    >
      <div className="relative flex items-center justify-center bg-white p-5">
        <span className="absolute top-4 left-4 z-10 rounded-full bg-navy px-3 py-1 text-xs font-medium tracking-wider text-white">
          STEP {stepLabel}
        </span>
        <div className={cn("relative w-full", variant === "compact" ? "h-40" : "h-52")}>
          <Image
            src={getOptimizedImageSrc(service.image.src, "logo")}
            alt={service.image.alt}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw"
            className="object-contain transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6 md:p-8">
        <h3 className="mb-3 !text-xl !font-medium text-navy-deep md:!text-2xl">{service.title}</h3>
        <p className={cn("flex-1 text-body", variant === "compact" && "line-clamp-4 text-[0.98rem]")}>
          {service.description}
        </p>
        <div className="mt-5 border-t border-navy/10 pt-3">
          <Link
            href={`/services/${service.slug}`}
            className="inline-flex min-h-11 items-center gap-2 py-2 font-medium text-navy transition-colors group-hover:text-brand-red"
          >
            Explore Service
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
