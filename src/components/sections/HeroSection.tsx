import Image from "next/image";
import { Phone } from "lucide-react";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { WaveBackdrop } from "@/components/ui/PageBanner";
import { Highlight } from "@/components/ui/SectionHeading";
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

function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <br className={i === 1 ? "hidden sm:block" : undefined} />}
          {part}
        </span>
      ))}
    </>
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
  const ctaPrimaryLabel = section?.ctaPrimaryLabel ?? "Free Counselling";
  const ctaPrimaryHref = section?.ctaPrimaryHref ?? "/contact#enquiry";
  const ctaSecondaryLabel = section?.ctaSecondaryLabel ?? "Explore Destinations";
  const ctaSecondaryHref = section?.ctaSecondaryHref ?? "/destinations";
  const heroImageUrl = section?.imageUrl ?? "/images/hero/hero-student.jpg";
  const heroImageAlt =
    section?.imageAlt ?? "Smiling international student holding a passport and boarding pass";
  const extra = section?.extraJson ?? {};
  const badgeLabel = typeof extra.badgeLabel === "string" ? extra.badgeLabel : "Since 2021";
  const quickStatsSuffix =
    typeof extra.quickStatsSuffix === "string"
      ? extra.quickStatsSuffix
      : "Trusted Guidance Across";
  const hotlineButtonLabel =
    typeof extra.hotlineButtonLabel === "string" ? extra.hotlineButtonLabel : "Direct Hotline";

  return (
    <div className="bg-white">
      <section className="relative isolate flex min-h-[540px] items-center overflow-hidden bg-[linear-gradient(105deg,#202b78_0%,#303a96_100%)] pt-24 pb-12 text-white sm:pt-28 sm:pb-16 lg:min-h-[84dvh] lg:pt-36 lg:pb-20">
        <WaveBackdrop />
        {/* Orbit ring echoing the CANBROAD emblem */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-[26rem] w-[26rem] rounded-full border border-white/10 lg:-top-16 lg:right-12 lg:h-[38rem] lg:w-[38rem]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-20 bottom-12 hidden h-72 w-72 rounded-full border border-white/10 lg:block"
        />

        <div className="relative z-10 container">
          <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div className="animate-[hero-in_0.85s_cubic-bezier(0.22,1,0.36,1)_both] md:pl-4 xl:pl-16">
              <p className="mb-2.5 text-sm font-light tracking-wide text-white/85 sm:mb-3 sm:text-base md:text-2xl">
                {eyebrow}
              </p>
              <h1 className="!text-white [text-wrap:balance]">
                <Lines text={headingBefore} />{" "}
                <Highlight className="!text-white">{headingHighlight}</Highlight>
              </h1>
              <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-white/85 sm:mt-5 sm:text-base md:text-lg">
                {body}
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <ButtonLink href={ctaPrimaryHref} variant="accent" size="lg" className="w-full sm:w-auto">
                  {ctaPrimaryLabel}
                </ButtonLink>
                <ButtonLink
                  href={ctaSecondaryHref}
                  variant="outline-light"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  {ctaSecondaryLabel}
                </ButtonLink>
              </div>
            </div>

            <div className="relative mx-auto flex w-full max-w-[230px] items-center justify-center min-[375px]:max-w-[265px] sm:max-w-[330px] lg:max-w-[420px]">
              <div
                aria-hidden="true"
                className="animate-[float_7s_ease-in-out_infinite] absolute inset-4 rounded-full bg-white/10 backdrop-blur-sm"
              />
              <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-full border-[8px] border-white/15 bg-surface shadow-2xl sm:border-[10px]">
                <Image
                  src={getOptimizedImageSrc(heroImageUrl, "hero")}
                  alt={heroImageAlt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 420px, 340px"
                  className="object-cover object-top"
                />
              </div>
              <div className="absolute -bottom-3 left-2 rounded-2xl border border-line bg-white px-3.5 py-2 text-navy-deep shadow-lg sm:-bottom-2 sm:-left-4 sm:px-4 sm:py-2.5">
                <p className="!text-[0.7rem] font-medium tracking-wider text-brand-red uppercase sm:!text-xs">
                  {badgeLabel}
                </p>
                <p className="!text-xs font-medium text-navy-deep sm:!text-sm">
                  {universities.value}
                  {universities.suffix} {universities.label}
                </p>
              </div>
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
