import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { PageSectionRecord, PublicContactBundle, Service } from "@/types";

interface ServicesSectionProps {
  section?: PageSectionRecord;
  services: Service[];
  contact: PublicContactBundle;
}

export function ServicesSection({ section, services, contact }: ServicesSectionProps) {
  const eyebrow = section?.eyebrow ?? "Canbroad Provides";
  const headingBefore = section?.headingBefore ?? "Expert";
  const headingHighlight = section?.headingHighlight ?? "Guidance";
  const headingAfter = section?.headingAfter ?? "\nWith You at Every Step.";
  const description =
    section?.subtitle ??
    "Comprehensive overseas education services covering every milestone from course selection to accommodation.";
  const ctaLabel = section?.ctaPrimaryLabel ?? "View Full Service Details";
  const ctaHref = section?.ctaPrimaryHref ?? "/services";
  const rawSecondary = section?.ctaSecondaryLabel?.trim();
  const secondaryLabel =
    !rawSecondary || /^Compare All \d+ Services$/i.test(rawSecondary)
      ? "Compare All Services"
      : rawSecondary;
  const secondaryHref = section?.ctaSecondaryHref ?? "/services";

  const extra = section?.extraJson ?? {};
  const promoBadge = typeof extra.promoBadge === "string" ? extra.promoBadge : "Free Consultation";
  const promoTitle =
    typeof extra.promoTitle === "string" ? extra.promoTitle : "Ready to Plan Your Study Abroad Path?";
  const promoBody =
    typeof extra.promoBody === "string"
      ? extra.promoBody
      : "Speak directly with a CANBROAD counsellor for tailored course, university, and visa support.";

  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            after={headingAfter}
            description={description}
          />
        </Reveal>

        {/* Four-step process row: a thin red line runs behind the cards and shows in the gaps.
            Vertical (centred) on mobile, horizontal from xl, hidden in the 2-column tablet layout. */}
        {services.length === 0 ? (
          <div className="mt-12 md:mt-16">
            <EmptyStateNotice
              title="No Services Listed"
              description="Consultancy services will appear here once published in the CMS."
            />
          </div>
        ) : (
          <div className="relative mt-12 md:mt-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-1.5 -translate-x-1/2 bg-brand-red md:hidden"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-[8%] left-[8%] hidden h-1.5 -translate-y-1/2 bg-brand-red xl:block"
            />

            <ol className="relative z-10 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-6 xl:flex xl:items-stretch xl:gap-5">
              {services.map((service, i) => (
                <li
                  key={service.slug}
                  className="md:max-xl:last:odd:col-span-2 md:max-xl:last:odd:mx-auto md:max-xl:last:odd:w-[calc(50%-0.75rem)] xl:min-w-0 xl:flex-1"
                >
                  <Reveal delay={i * 70} className="h-full">
                    <article className="group flex h-full flex-col rounded-[1.75rem] border border-navy/30 bg-surface p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-navy hover:shadow-lift md:p-7">
                      <span className="text-xs font-medium tracking-[0.2em] text-brand-red uppercase">
                        Step {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className="mt-2 !text-lg !leading-snug !font-medium text-navy-deep md:!text-[1.35rem]">
                        {service.title}
                      </h3>
                      <p className="mt-3 line-clamp-6 flex-1 text-[0.92rem] leading-relaxed text-body">
                        {service.description}
                      </p>
                      <Link
                        href={`/services/${service.slug}`}
                        className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 self-center py-2 text-sm font-medium text-navy transition-colors group-hover:text-brand-red"
                      >
                        Explore Service
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    </article>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Call-to-action banner spanning full section container width */}
        <Reveal delay={120} className="mt-12 md:mt-16">
          <div className="relative overflow-hidden rounded-3xl bg-navy-deep px-6 py-8 text-white shadow-lift sm:px-10 sm:py-10 lg:px-12 lg:py-11">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_88%_24%,rgba(96,132,255,0.22),transparent_48%)]"
            />
            <div className="relative z-10 flex flex-col items-center justify-between gap-6 text-center lg:flex-row lg:gap-10 lg:text-left">
              <div className="max-w-2xl">
                <span className="inline-block rounded-full bg-brand-red px-3.5 py-1 text-xs font-medium tracking-wider uppercase">
                  {promoBadge}
                </span>
                <h3 className="mt-3 !text-2xl !font-light !leading-snug !text-white sm:!text-3xl">
                  {promoTitle}
                </h3>
                {promoBody && (
                  <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
                    {promoBody}
                  </p>
                )}
              </div>

              <div className="flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row lg:shrink-0 lg:justify-end">
                <ButtonAnchor
                  href={contact.primaryTel}
                  variant="accent"
                  size="lg"
                  className="w-full whitespace-nowrap sm:w-auto"
                >
                  <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Call {contact.primaryDisplay}
                </ButtonAnchor>
                <ButtonLink
                  href={secondaryHref}
                  variant="outline-light"
                  size="lg"
                  className="w-full whitespace-nowrap sm:w-auto"
                >
                  {secondaryLabel}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>

        <div className="mt-10 flex justify-center">
          <ButtonLink href={ctaHref} variant="primary" size="lg">
            {ctaLabel}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
