import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { PageSectionRecord, PublicSiteSettings, Stat } from "@/types";

interface PartnersAboutSectionProps {
  section?: PageSectionRecord;
  statsMap: Record<string, Stat>;
  settings: PublicSiteSettings;
}

export function PartnersAboutSection({
  section,
  statsMap,
  settings,
}: PartnersAboutSectionProps) {
  const universities = statsMap.universities ?? {
    value: 500,
    suffix: "+",
    label: "Partner Universities",
  };
  const countries = statsMap.countries ?? { value: 8, suffix: "", label: "Study Countries" };

  const eyebrow = section?.eyebrow ?? "About CANBROAD";
  const headingBefore = section?.headingBefore ?? "Our University";
  const headingHighlight = section?.headingHighlight ?? "Network";
  const subtitle =
    section?.subtitle ??
    `Connecting ambitious students with trusted international universities since ${settings.foundedLabel}.`;
  const cardTitle = section?.headingFull ?? "Moulding Aspirations Into Academic Success";
  const body =
    section?.body ??
    `Since its foundation in ${settings.foundedLabel}, our primary goal has been to give students thorough and ongoing support throughout the study abroad experience. At Canbroad, we are committed to moulding ambitious students’ aspirations and encouraging them to embark on a path of academic success and personal development.`;
  const bodySecondary =
    section?.bodySecondary ??
    "As the market leader in comprehensive study abroad solutions, we strive to be your reliable partner in achieving your educational goals.";
  const imageUrl = section?.imageUrl ?? "/images/universities/campus.jpg";
  const imageAlt =
    section?.imageAlt ?? "Historic university campus quad with students walking across green lawns";
  const extra = section?.extraJson ?? {};
  const cardEyebrow =
    typeof extra.cardEyebrow === "string" ? extra.cardEyebrow : "Welcome to CANBROAD";
  const ctaPrimaryLabel = section?.ctaPrimaryLabel ?? "About Us";
  const ctaPrimaryHref = section?.ctaPrimaryHref ?? "/about";
  const ctaSecondaryLabel = section?.ctaSecondaryLabel ?? "University Partners";
  const ctaSecondaryHref = section?.ctaSecondaryHref ?? "/universities";

  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            description={subtitle}
          />
        </Reveal>

        <Reveal delay={120} className="mt-12 md:mt-20">
          <div className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-2">
            <div className="relative min-h-[280px] bg-soft lg:min-h-[420px]">
              <Image
                src={getOptimizedImageSrc(imageUrl, "card")}
                alt={imageAlt}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-navy-ink/75 via-navy-ink/20 to-transparent"
              />
              <div className="relative flex h-full items-end p-6 md:p-10">
                <div className="flex flex-wrap gap-3">
                  <span className="rounded-xl bg-white/95 px-4 py-2 text-sm font-medium text-navy-deep shadow backdrop-blur-sm md:text-base">
                    {universities.value}
                    {universities.suffix} {universities.label}
                  </span>
                  <span className="rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white shadow md:text-base">
                    {countries.value} Study Countries
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center bg-navy-deep p-7 text-white sm:p-10 lg:p-14">
              <p className="text-xs font-medium tracking-[0.2em] text-white/75 uppercase">
                {cardEyebrow}
              </p>
              <h3 className="mt-2 !text-2xl !font-light !text-white md:!text-4xl">{cardTitle}</h3>
              <p className="mt-5 leading-relaxed text-white/85">{body}</p>
              {bodySecondary && <p className="mt-4 leading-relaxed text-white/80">{bodySecondary}</p>}

              <div className="mt-8 flex flex-wrap gap-4">
                <ButtonLink href={ctaPrimaryHref} variant="accent" size="md">
                  {ctaPrimaryLabel}
                </ButtonLink>
                <ButtonLink href={ctaSecondaryHref} variant="outline-light" size="md">
                  {ctaSecondaryLabel}
                </ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
