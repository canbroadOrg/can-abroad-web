import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SnapCarousel } from "@/components/ui/SnapCarousel";
import { getOptimizedImageSrc, isCloudinaryUrl, MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import type { Destination, PageSectionRecord, PartnerUniversity, PublicSiteSettings, Stat } from "@/types";
import { Highlight } from "@/components/ui/SectionHeading";

interface PartnersAboutSectionProps {
  section?: PageSectionRecord;
  statsMap: Record<string, Stat>;
  settings: PublicSiteSettings;
  /** Active partner universities from the database (may be empty). */
  universities?: PartnerUniversity[];
  /** Active study destinations – used for campus imagery and as the honest fallback. */
  destinations?: Destination[];
}

const slideClass = "basis-full lg:basis-1/2";

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && w.length > 2)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

interface SplitCardProps {
  imageSrc: string;
  imageAlt: string;
  overlayTitle: string;
  /** Logo shown in the blob on the information panel (optional). */
  logo?: { src: string; alt: string };
  initials: string;
  metaLines: string[];
  boldLine: string;
  action?: { href: string; label: string };
}

function SplitCard({
  imageSrc,
  imageAlt,
  overlayTitle,
  logo,
  initials,
  metaLines,
  boldLine,
  action,
}: SplitCardProps) {
  return (
    <article className="grid h-52 grid-cols-2 overflow-hidden rounded-2xl bg-navy-deep text-white shadow-card sm:h-56 md:h-60">
      <div className="relative bg-soft">
        <Image
          src={getOptimizedImageSrc(imageSrc, "card")}
          alt={imageAlt}
          fill
          unoptimized={isCloudinaryUrl(imageSrc)}
          sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 45vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-navy-ink/80 via-navy-ink/15 to-transparent"
        />
        <p className="absolute right-3 bottom-4 left-4 text-lg leading-tight font-light text-white drop-shadow sm:text-xl md:text-2xl">
          {overlayTitle}
        </p>
      </div>

      <div className="flex flex-col items-center justify-center gap-2.5 px-3 text-center md:px-4">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[46%_54%_52%_48%/52%_46%_54%_48%] bg-white md:h-24 md:w-24">
          {logo ? (
            <Image
              src={getOptimizedImageSrc(logo.src, "logo")}
              alt={logo.alt}
              fill
              unoptimized={isCloudinaryUrl(logo.src)}
              sizes="96px"
              className="object-contain p-3"
            />
          ) : (
            <span aria-hidden="true" className="font-accent text-2xl font-bold text-navy-deep">
              {initials}
            </span>
          )}
        </div>
        <div className="text-[0.8rem] leading-snug text-white/80 md:text-sm">
          {metaLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p className="mt-0.5 line-clamp-2 font-semibold text-white">{boldLine}</p>
        </div>
        {action && (
          <Link
            href={action.href}
            className="text-xs font-medium text-white underline decoration-brand-red decoration-2 underline-offset-4 hover:text-white/80"
          >
            {action.label}
          </Link>
        )}
      </div>
    </article>
  );
}

export function PartnersAboutSection({
  section,
  statsMap,
  settings,
  universities = [],
  destinations = [],
}: PartnersAboutSectionProps) {
  const universitiesStat = statsMap.universities;
  const headingBefore = section?.headingBefore ?? "Our University";
  const headingHighlight = section?.headingHighlight ?? "Network";
  const subtitle =
    section?.subtitle ??
    `Connecting ambitious students with trusted international universities since ${settings.foundedLabel}.`;
  const eyebrow = section?.eyebrow ?? "About CANBROAD";
  const viewAllLabel = section?.ctaSecondaryLabel ?? "View All";
  const viewAllHref = section?.ctaSecondaryHref ?? "/universities";
  const fallbackImage = section?.imageUrl ?? MEDIA_DEFAULTS.universityCampus;
  const fallbackAlt = section?.imageAlt ?? "University campus";

  const destinationBySlug = new Map(destinations.map((d) => [d.slug, d]));
  const hasUniversities = universities.length > 0;

  return (
    <section className="section-pad overflow-x-clip bg-surface">
      <div className="container">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-3 text-sm font-medium tracking-[0.2em] text-brand-red uppercase">{eyebrow}</p>
            <h2 className="md:!leading-[1.25] xl:!leading-[1.3]">
              {headingBefore}
              <br />
              <Highlight>{headingHighlight}</Highlight>
            </h2>
            <p className="mt-5 text-lg text-muted">
              {subtitle}
              {universitiesStat ? (
                <>
                  {" "}
                  <span className="font-medium text-navy-deep">
                    {universitiesStat.value}
                    {universitiesStat.suffix} {universitiesStat.label}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </Reveal>

        <Reveal delay={120} className="mt-10 md:mt-14">
          <SnapCarousel
            label={hasUniversities ? "Partner universities" : "Study destinations"}
            itemClassName={slideClass}
            surface="light"
            viewAll={
              <ButtonLink href={viewAllHref} variant="primary" size="md">
                {viewAllLabel}
              </ButtonLink>
            }
          >
            {hasUniversities
              ? universities.map((uni) => {
                  const dest = destinationBySlug.get(uni.destinationSlug ?? "");
                  return (
                    <SplitCard
                      key={uni.slug ?? uni.name}
                      imageSrc={dest?.image.src ?? fallbackImage}
                      imageAlt={dest ? `${dest.name} – ${dest.image.alt}` : fallbackAlt}
                      overlayTitle={uni.name}
                      logo={uni.logo ? { src: uni.logo.src, alt: uni.logo.alt } : undefined}
                      initials={initialsOf(uni.name)}
                      metaLines={[uni.city, uni.country].filter((v): v is string => Boolean(v))}
                      boldLine={uni.name}
                    />
                  );
                })
              : destinations.map((dest) => (
                  <SplitCard
                    key={dest.slug}
                    imageSrc={dest.image.src}
                    imageAlt={dest.image.alt}
                    overlayTitle={dest.name}
                    initials={initialsOf(dest.name) || dest.name.slice(0, 2).toUpperCase()}
                    metaLines={["Study destination"]}
                    boldLine={dest.name}
                    action={{ href: `/destinations/${dest.slug}`, label: dest.ctaLabel || "Explore" }}
                  />
                ))}
          </SnapCarousel>
        </Reveal>
      </div>
    </section>
  );
}
