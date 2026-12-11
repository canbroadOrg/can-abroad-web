import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, ExternalLink, MapPin, Phone } from "lucide-react";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getActivePartnerUniversities } from "@/lib/queries/universities";
import { getActiveStats, indexStats } from "@/lib/queries/statistics";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/CardGrid";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/universities");
}

export default async function UniversitiesPage() {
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

  const [shell, sectionsRes, universitiesRes, statsRes] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("universities"),
    getActivePartnerUniversities(),
    getActiveStats(),
  ]);

  if (!shell.dbAvailable || !sectionsRes.dbAvailable || !universitiesRes.dbAvailable || !statsRes.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const partnerUniversities = universitiesRes.data;
  const statsMap = indexStats(statsRes.data);
  const { contact } = shell;

  const universitiesStat = statsMap.universities;
  const countriesStat = statsMap.countries;

  const banner = sections.banner;
  const overview = sections.overview;

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "University"}
        highlight={banner?.headingHighlight ?? "Partners"}
        subtitle={
          banner?.subtitle ??
          (universitiesStat && countriesStat
            ? `Access guidance for ${universitiesStat.prefix ?? ""}${universitiesStat.value}${universitiesStat.suffix} partner universities across ${countriesStat.prefix ?? ""}${countriesStat.value}${countriesStat.suffix ?? ""} international study destinations.`
            : "Explore partner universities across our supported international study destinations.")
        }
        crumbs={[{ label: "University Partners" }]}
        image={
          banner?.imageUrl
            ? {
                src: banner.imageUrl,
                alt: banner.imageAlt ?? "",
              }
            : undefined
        }
      />

      <section className="section-pad bg-white">
        <div className="container">
          {overview && (
            <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-line bg-surface shadow-card lg:grid-cols-2">
              {overview.imageUrl ? (
                <div className="relative min-h-[260px] bg-soft lg:min-h-[380px]">
                  <Image
                    src={getOptimizedImageSrc(overview.imageUrl, "card")}
                    alt={overview.imageAlt ?? ""}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="min-h-[260px] bg-soft lg:min-h-[380px]" aria-hidden="true" />
              )}

              <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
                {(overview.eyebrow || universitiesStat) && (
                  <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-navy shadow-xs">
                    <Building2 className="h-4 w-4 text-brand-red" aria-hidden="true" />
                    {overview.eyebrow ??
                      `${universitiesStat?.value}${universitiesStat?.suffix ?? ""} ${universitiesStat?.label ?? ""}`}
                  </span>
                )}
                <h2 className="mt-4 !text-3xl !font-light md:!text-4xl">
                  {overview.headingBefore ?? "Matching Your Profile With the"}{" "}
                  <span className="font-accent font-bold">
                    {overview.headingHighlight ?? "Right Institution"}
                  </span>
                </h2>
                {overview.body && (
                  <p className="mt-4 leading-relaxed text-body">{overview.body}</p>
                )}
                <div className="mt-7 flex flex-wrap gap-3">
                  <ButtonLink
                    href={overview.ctaPrimaryHref ?? "/contact#enquiry"}
                    variant="accent"
                    size="md"
                  >
                    {overview.ctaPrimaryLabel ?? "Request University Shortlist"}
                  </ButtonLink>
                  <ButtonAnchor href={contact.primaryTel} variant="primary" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call {contact.primaryDisplay}
                  </ButtonAnchor>
                </div>
              </div>
            </div>
          )}

          {/* Real Partner Universities Directory (only rendered when records exist in MySQL) */}
          {partnerUniversities.length > 0 && (
            <div className="mt-16 md:mt-20">
              <Reveal>
                <SectionHeading
                  eyebrow="Verified Partners"
                  before="Featured Partner"
                  highlight="Universities"
                  description="Explore institutions currently listed in our verified partner network."
                />
              </Reveal>

              <CardGrid columns={3} gap="md" className="mt-12">
                {partnerUniversities.map((uni, i) => (
                  <Reveal key={uni.slug ?? uni.name} delay={i * 40}>
                    <article className="flex h-full flex-col justify-between rounded-2xl border border-line bg-white p-6 shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                      <div>
                        <div className="flex items-start gap-4">
                          {uni.logo?.src ? (
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-surface p-1.5">
                              <Image
                                src={getOptimizedImageSrc(uni.logo.src, "logo")}
                                alt={uni.logo.alt}
                                fill
                                sizes="56px"
                                className="object-contain"
                              />
                            </div>
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-surface text-navy">
                              <Building2 className="h-6 w-6" aria-hidden="true" />
                            </div>
                          )}
                          <div>
                            <h3 className="!text-xl !font-medium text-navy-deep">{uni.name}</h3>
                            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                              <MapPin className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
                              <span>
                                {uni.city ? `${uni.city}, ${uni.country}` : uni.country}
                              </span>
                            </p>
                          </div>
                        </div>

                        {uni.description && (
                          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-body">
                            {uni.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-3">
                        {uni.websiteUrl ? (
                          <a
                            href={uni.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-navy hover:text-brand-red"
                          >
                            Website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        ) : uni.destinationSlug ? (
                          <Link
                            href={`/destinations/${uni.destinationSlug}`}
                            className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-navy hover:text-brand-red"
                          >
                            {uni.country} Guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <span />
                        )}
                        <Link
                          href={`/contact?destination=${encodeURIComponent(uni.country)}#enquiry`}
                          className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-brand-red hover:underline"
                        >
                          Enquire
                        </Link>
                      </div>
                    </article>
                  </Reveal>
                ))}
              </CardGrid>
            </div>
          )}

          {/* Empty state when no partner universities exist in TiDB */}
          {partnerUniversities.length === 0 && (
            <div className="mt-16 md:mt-20">
              <EmptyStateNotice
                title="No Partner Universities Listed"
                description="Partner university profiles will appear here once published in the CMS."
              />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
