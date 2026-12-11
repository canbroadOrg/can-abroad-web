import type { Metadata } from "next";
import Image from "next/image";
import { Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getActiveServices } from "@/lib/queries/services";
import { getActiveStats, indexStats } from "@/lib/queries/statistics";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/CardGrid";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/services");
}

export default async function ServicesPage() {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const [shell, sectionsRes, servicesRes, statsRes] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("services"),
    getActiveServices(),
    getActiveStats(),
  ]);

  if (!shell.dbAvailable || !sectionsRes.dbAvailable || !servicesRes.dbAvailable || !statsRes.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const services = servicesRes.data;
  const statsMap = indexStats(statsRes.data);
  const { settings, contact } = shell;

  const universities = statsMap.universities;
  const countries = statsMap.countries;
  const admissions = statsMap.admissions;

  const banner = sections.banner;
  const overview = sections.overview;
  const bottomCta = sections.bottom_cta;
  const promoBadge =
    typeof overview?.extraJson?.promoBadge === "string"
      ? overview.extraJson.promoBadge
      : "Need Advice?";
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Our"}
        highlight={banner?.headingHighlight ?? "Services"}
        subtitle={
          banner?.subtitle ??
          "Thorough and ongoing support from initial course advice to university applications, visa assistance and accommodation."
        }
        crumbs={[{ label: "Our Services" }]}
        image={
          banner?.imageUrl
            ? {
                src: banner.imageUrl,
                alt: banner.imageAlt ?? "",
              }
            : undefined
        }
      />

      {/* Overlapping dark navy summary strip */}
      {(universities || countries || admissions) && (
        <div className="bg-white pt-6">
          <div className="container">
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 rounded-3xl bg-navy-deep px-8 py-8 text-white shadow-lift md:grid-cols-3 md:gap-10 md:px-12 md:py-10">
              {universities && (
                <div>
                  <p className="font-accent text-3xl font-bold">
                    {universities.prefix ?? ""}
                    {universities.value}
                    {universities.suffix}
                  </p>
                  <p className="mt-1 text-lg text-white/80">{universities.label}</p>
                </div>
              )}
              {countries && (
                <div>
                  <p className="font-accent text-3xl font-bold">
                    {countries.prefix ?? ""}
                    {countries.value}
                    {countries.suffix} {countries.label}
                  </p>
                  <p className="mt-1 text-lg text-white/80">Global Study Destinations</p>
                </div>
              )}
              {admissions && (
                <div>
                  <p className="font-accent text-3xl font-bold">
                    {admissions.prefix ?? ""}
                    {admissions.value}
                    {admissions.suffix} {admissions.label}
                  </p>
                  {settings.foundedLabel && (
                    <p className="mt-1 text-lg text-white/80">Since {settings.foundedLabel}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* All CANBROAD Services */}
      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={overview?.eyebrow ?? "Canbroad Provides"}
              before={overview?.headingBefore ?? "End-to-End"}
              highlight={overview?.headingHighlight ?? "Support"}
              description={
                overview?.subtitle ??
                "Each stage of your international education plan is handled by dedicated CANBROAD advisers."
              }
            />
          </Reveal>

          {services.length === 0 ? (
            <div className="mt-12 md:mt-16">
              <EmptyStateNotice
                title="No Services Listed"
                description="Consultancy services will appear here once published in the CMS."
              />
            </div>
          ) : (
            <CardGrid columns={2} gap="lg" className="mx-auto mt-12 max-w-6xl md:mt-16">
              {services.map((service, i) => (
                <Reveal key={service.slug} delay={i * 70}>
                  <ServiceCard service={service} index={i} variant="detailed" />
                </Reveal>
              ))}

              {/* 6th slot completes symmetric 2-column grid */}
              <Reveal delay={services.length * 70}>
                <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-line bg-navy-deep p-8 text-white shadow-lift">
                  <div>
                    <span className="inline-block rounded-full bg-brand-red px-3 py-1 text-xs font-medium tracking-wider uppercase">
                      {promoBadge}
                    </span>
                    <h3 className="mt-4 !text-2xl !font-medium !text-white md:!text-3xl">
                      {overview?.headingFull ?? "Not Sure Which Service to Start With?"}
                    </h3>
                    <p className="mt-3 text-white/85">
                      {overview?.body ??
                        "Start with a free Study Abroad Counselling session and our team will map out your course, applications, visa and housing step by step."}
                    </p>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <ButtonLink
                      href={overview?.ctaPrimaryHref ?? "/contact#enquiry"}
                      variant="accent"
                      size="md"
                    >
                      {overview?.ctaPrimaryLabel ?? "Book Free Counselling"}
                    </ButtonLink>
                    <ButtonAnchor href={contact.primaryTel} variant="light" size="md">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      {overview?.ctaSecondaryLabel ?? "Call Hotline"}
                    </ButtonAnchor>
                  </div>
                </div>
              </Reveal>
            </CardGrid>
          )}
        </div>
      </section>

      {/* Bottom CTA panel */}
      {bottomCta && (
        <section className="section-pad bg-surface">
          <div className="container">
            <div className="mx-auto grid max-w-5xl items-center gap-8 rounded-3xl border border-line bg-white p-6 shadow-card md:grid-cols-[1.2fr_0.9fr] md:p-12">
              <div>
                <h2 className="!text-3xl !font-light md:!text-4xl">
                  {bottomCta.headingBefore ?? "Need to Know"}{" "}
                  <span className="font-accent font-bold">
                    {bottomCta.headingHighlight ?? "How We Help?"}
                  </span>
                </h2>
                <p className="mt-4 text-body">
                  {bottomCta.body ??
                    "Reach out to our office directly by phone or WhatsApp for straightforward advice on eligibility, intakes and documentation."}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonAnchor href={contact.primaryTel} variant="primary" size="md">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                    {bottomCta.ctaPrimaryLabel ?? "Call Us"}
                  </ButtonAnchor>
                  <ButtonAnchor
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="accent"
                    size="md"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    {bottomCta.ctaSecondaryLabel ?? "Drop a Text"}
                  </ButtonAnchor>
                </div>
              </div>

              {bottomCta.imageUrl && (
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-soft">
                  <Image
                    src={getOptimizedImageSrc(bottomCta.imageUrl, "card")}
                    alt={bottomCta.imageAlt ?? ""}
                    fill
                    sizes="(min-width: 768px) 40vw, 100vw"
                    className="object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
