import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ImageAsset } from "@/types";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { Highlight } from "@/components/ui/SectionHeading";

export interface Crumb {
  label: string;
  href?: string;
}

interface PageBannerProps {
  before?: string;
  highlight: string;
  after?: string;
  subtitle?: string;
  crumbs?: Crumb[];
  image?: ImageAsset;
  /** Optional image position within its circular frame. */
  imagePosition?: string;
}

/** Decorative wave lines + bottom curve shared by hero and inner page banners. */
export function WaveBackdrop() {
  return (
    <>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-10 w-full opacity-80"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        fill="none"
      >
        <path d="M0 120C240 40 480 40 720 110s480 70 720-10" stroke="rgba(255,255,255,0.10)" strokeWidth="2" />
        <path d="M0 150C260 70 500 70 740 140s470 60 700-20" stroke="rgba(255,255,255,0.07)" strokeWidth="2" />
        <path d="M0 90C220 10 460 10 700 80s500 80 740 0" stroke="rgba(255,255,255,0.05)" strokeWidth="2" />
      </svg>
    </>
  );
}

export function PageBanner({
  before,
  highlight,
  after,
  subtitle,
  crumbs,
  image,
  imagePosition = "50% 40%",
}: PageBannerProps) {
  return (
    <section className="relative isolate overflow-hidden bg-[linear-gradient(100deg,#202b78_0%,#303a96_100%)] pt-28 pb-14 text-white sm:pt-32 sm:pb-16 md:pt-44 md:pb-20">
      <WaveBackdrop />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 -z-0 h-80 w-80 rounded-full border-[40px] border-white/[0.04] md:h-[28rem] md:w-[28rem]"
      />
      <div className="relative z-10 container">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="md:pl-6 xl:pl-20">
            {crumbs && crumbs.length > 0 && (
              <nav aria-label="Breadcrumb" className="mb-4 sm:mb-5">
                <ol className="flex flex-wrap items-center gap-1.5 text-sm text-white/75">
                  <li>
                    <Link href="/" className="hover:text-white">
                      Home
                    </Link>
                  </li>
                  {crumbs.map((c, i) => (
                    <li key={c.label} className="flex items-center gap-1.5">
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {c.href && i < crumbs.length - 1 ? (
                        <Link href={c.href} className="hover:text-white">
                          {c.label}
                        </Link>
                      ) : (
                        <span aria-current="page" className="text-white">
                          {c.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <h1 className="!text-white [text-wrap:balance]">
              {before && <span className="font-light">{before} </span>}
              <Highlight className="!text-white">{highlight}</Highlight>
              {after && <span className="font-light"> {after}</span>}
            </h1>
            {subtitle && (
              <p className="mt-4 max-w-2xl text-base text-white/85 sm:mt-5 sm:text-lg md:text-2xl md:leading-snug">{subtitle}</p>
            )}
          </div>
          {image && (
            <div className="hidden lg:block">
              <div className="relative h-60 w-60 overflow-hidden rounded-full border-[10px] border-white/10 shadow-2xl xl:h-72 xl:w-72">
                <Image
                  src={getOptimizedImageSrc(image.src, "hero")}
                  alt={image.alt}
                  fill
                  priority
                  sizes="288px"
                  className="object-cover"
                  style={{ objectPosition: imagePosition }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
      <svg
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px w-full text-white"
        viewBox="0 0 1440 40"
        preserveAspectRatio="none"
        height="28"
      >
        <path fill="currentColor" d="M0 40V22C240 2 480 2 720 18s480 14 720-6v28H0Z" />
      </svg>
    </section>
  );
}
