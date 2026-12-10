import Image from "next/image";
import { Phone } from "lucide-react";
import { ButtonAnchor } from "@/components/ui/Button";
import { Highlight } from "@/components/ui/SectionHeading";
import { HeroFlightPath } from "@/components/sections/HeroFlightPath";
import { getOptimizedImageSrc, MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import type {
  Destination,
  PageSectionRecord,
  PublicContactBundle,
  PublicSiteSettings,
  Service,
  Stat,
} from "@/types";

interface HeroSectionProps {
  section?: PageSectionRecord;
  destinations: Destination[];
  services: Service[];
  statsMap: Record<string, Stat>;
  settings: PublicSiteSettings;
  contact: PublicContactBundle;
}

const LEGACY_OPAQUE_HERO_IMAGE = MEDIA_DEFAULTS.heroStudentLegacy;
const CUTOUT_HERO_IMAGE = MEDIA_DEFAULTS.heroStudentCutout;

const PRIMARY_HEXAGON_PATH =
  "M 349.54,122.89 Q 376.87,149.28 367.68,186.15 L 341.55,290.95 Q 332.36,327.82 295.83,338.29 L 192.01,368.06 Q 155.49,378.53 128.15,352.14 L 50.46,277.11 Q 23.13,250.72 32.32,213.85 L 58.45,109.05 Q 67.64,72.18 104.17,61.71 L 207.99,31.94 Q 244.51,21.47 271.85,47.86 Z";
const SECONDARY_HEXAGON_PATH =
  "M 374.40,187.78 Q 390.13,226.72 364.27,259.82 L 297.78,344.92 Q 271.92,378.02 230.33,372.17 L 123.38,357.14 Q 81.79,351.30 66.06,312.36 L 25.60,212.22 Q 9.87,173.28 35.73,140.18 L 102.22,55.08 Q 128.08,21.98 169.67,27.83 L 276.62,42.86 Q 318.21,48.70 333.94,87.64 Z";

function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && (
            <>
              {" "}
              <br className={i === 1 ? "hidden sm:block" : undefined} />
            </>
          )}
          {part}
        </span>
      ))}
    </>
  );
}

/**
 * Overlapping translucent geometric rounded-hexagon backdrop behind the student cutout,
 * subtly illuminating the silhouette against CANBROAD's brand blue gradient.
 */
function HeroGeometricBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-6 left-1/2 z-0 aspect-square w-[114%] -translate-x-1/2 sm:-top-8 md:-top-10 lg:-top-14"
    >
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(145,166,255,0.22)_0%,transparent_68%)]" />
      <svg viewBox="0 0 400 400" className="relative h-full w-full" fill="none">
        <defs>
          <linearGradient id="canbroad-hero-hex" x1="88%" y1="10%" x2="14%" y2="88%">
            <stop offset="0%" stopColor="#9EB0FF" stopOpacity="0.12" />
            <stop offset="48%" stopColor="#DCE3FF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        <path
          d={SECONDARY_HEXAGON_PATH}
          fill="#FFFFFF"
          fillOpacity="0.08"
          transform="translate(10, -8) scale(1.03)"
        />
        <path d={PRIMARY_HEXAGON_PATH} fill="url(#canbroad-hero-hex)" />
      </svg>
    </div>
  );
}

export function HeroSection({
  section,
  destinations,
  services,
  statsMap,
  settings,
  contact,
}: HeroSectionProps) {
  const admissions = statsMap.admissions ?? { value: 700, suffix: "+", label: "Admissions" };
  const universities = statsMap.universities ?? {
    value: 500,
    suffix: "+",
    label: "Partner Universities",
  };
  const countries = statsMap.countries ?? { value: 8, suffix: "", label: "Countries" };

  const tickerItems = [
    ...destinations.map((d) => ({ text: d.name, kind: "destination" as const })),
    ...services.map((s) => ({ text: s.shortTitle, kind: "service" as const })),
  ];

  const eyebrow = section?.eyebrow ?? settings.tagline;
  const headingBefore = section?.headingBefore ?? "Your Global Education\nJourney Starts";
  const headingHighlight = section?.headingHighlight ?? "Here.";
  const body =
    section?.body ??
    "Since April 2021, CANBROAD has supported ambitious students with course advice, counselling, university applications, visa assistance and accommodation across 8 study destinations.";

  // Swap legacy studio-white JPEG path to transparent cutout while honoring any custom CMS upload
  const rawHeroImageUrl = section?.imageUrl?.trim();
  const heroImageUrl =
    !rawHeroImageUrl || rawHeroImageUrl === LEGACY_OPAQUE_HERO_IMAGE
      ? CUTOUT_HERO_IMAGE
      : rawHeroImageUrl;
  const heroImageAlt =
    section?.imageAlt ?? "Smiling international student holding a passport and boarding pass";

  const extra = section?.extraJson ?? {};
  const quickStatsSuffix =
    typeof extra.quickStatsSuffix === "string"
      ? extra.quickStatsSuffix
      : "Trusted Guidance Across";
  const hotlineButtonLabel =
    typeof extra.hotlineButtonLabel === "string" ? extra.hotlineButtonLabel : "Direct Hotline";

  return (
    <div className="bg-white">
      <section className="relative isolate flex min-h-[540px] flex-col overflow-hidden bg-[linear-gradient(105deg,#202b78_0%,#303a96_100%)] pt-24 pb-0 text-white sm:min-h-[580px] sm:pt-28 md:min-h-[600px] md:pt-28 lg:min-h-[min(84dvh,840px)] lg:pt-32">
        {/* Ambient radial highlight integrated with the brand blue background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_54%,rgba(120,140,255,0.20),transparent_54%)]"
        />

        {/* Curved dotted flight path, concentric markers, and animated tangent-following airplane */}
        <HeroFlightPath />

        <div className="relative z-20 container flex flex-1 flex-col justify-between gap-4 md:grid md:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] md:items-center md:gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10">
          <div className="min-w-0 animate-[hero-in_0.85s_cubic-bezier(0.22,1,0.36,1)_both] pt-1 pb-2 md:pt-10 md:pb-28 md:pl-4 lg:pt-14 lg:pb-32 xl:pl-16">
            <p className="mb-2 text-sm font-light tracking-wide text-white/85 sm:mb-3 sm:text-lg md:text-xl xl:text-2xl">
              {eyebrow}
            </p>
            <h1 className="!font-light !text-white [text-wrap:balance]">
              <Lines text={headingBefore} />{" "}
              <Highlight
                className="!font-bold !text-white"
                barClassName="bg-brand-red !-bottom-0.5 md:!bottom-0 !h-2 lg:!h-3.5 !rounded-[2px]"
              >
                {headingHighlight}
              </Highlight>
            </h1>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-white/85 sm:mt-5 sm:text-base md:text-lg">
              {body}
            </p>
          </div>

          <div className="relative flex min-w-0 justify-center self-end pt-3 md:justify-end md:pt-8">
            <div className="relative w-[210px] min-[375px]:w-[235px] sm:w-[270px] md:w-[265px] lg:w-[325px] xl:w-[375px] 2xl:w-[400px]">
              <HeroGeometricBackdrop />
              <Image
                src={getOptimizedImageSrc(heroImageUrl, "hero")}
                alt={heroImageAlt}
                width={701}
                height={1081}
                preload
                sizes="(min-width: 1536px) 400px, (min-width: 1280px) 375px, (min-width: 1024px) 325px, (min-width: 768px) 265px, 240px"
                className="relative z-10 block h-auto w-full object-contain object-bottom"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Quick stats & hotline strip */}
      <div className="container">
        <div className="flex flex-col items-center justify-between gap-4 py-5 md:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center text-base font-light text-navy-deep sm:gap-x-4 sm:text-lg md:justify-start md:text-left md:text-2xl">
            <span className="inline-flex items-baseline gap-1.5">
              <strong className="font-accent font-semibold italic text-navy">
                {admissions.value}
                {admissions.suffix}
              </strong>
              <span>{admissions.label}</span>
            </span>
            <span aria-hidden="true" className="hidden text-muted md:inline">
              |
            </span>
            <span className="inline-flex items-baseline gap-1.5">
              <strong className="font-accent font-semibold italic text-navy">
                {universities.value}
                {universities.suffix}
              </strong>
              <span>{universities.label}</span>
            </span>
            <span aria-hidden="true" className="hidden text-muted md:inline">
              |
            </span>
            <span>
              {quickStatsSuffix}{" "}
              <strong className="font-accent font-semibold italic text-navy">
                {countries.value}
                {countries.suffix} {countries.label}
              </strong>
            </span>
          </div>

          <ButtonAnchor
            href={contact.primaryTel}
            variant="primary"
            size="lg"
            className="w-full max-w-xs md:w-auto md:!rounded-[20px] md:!text-2xl"
          >
            <Phone className="h-5 w-5 md:h-6 md:w-6" aria-hidden="true" />
            {hotlineButtonLabel}
          </ButtonAnchor>
        </div>
      </div>

      {/* Infinite marquee strip of CANBROAD's active destinations & services */}
      {tickerItems.length > 0 && (
        <div className="overflow-hidden border-y border-line bg-white py-5">
          <div className="flex w-max animate-[marquee_40s_linear_infinite] items-center">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center" aria-hidden={dup === 1 || undefined}>
                {tickerItems.map((item) => (
                  <span
                    key={`${dup}-${item.text}`}
                    className="mx-5 inline-flex items-center gap-3 text-base font-normal text-navy-deep md:mx-8 md:text-lg"
                  >
                    <span
                      aria-hidden="true"
                      className={
                        item.kind === "destination"
                          ? "h-2 w-2 rounded-full bg-brand-red"
                          : "h-2 w-2 rounded-full bg-navy"
                      }
                    />
                    {item.text}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
