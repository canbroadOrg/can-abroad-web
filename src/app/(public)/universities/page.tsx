import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, ExternalLink, Globe, MapPin, Phone } from "lucide-react";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { getOptimizedImageSrc, MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getActivePartnerUniversities } from "@/lib/queries/universities";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveStats, indexStats } from "@/lib/queries/statistics";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb(
    "/universities",
    "University Partners",
    "CANBROAD connects students with 500+ partner universities across 8 study destinations including the UK, Canada, France, Australia, USA, Germany, Switzerland and Poland.",
  );
}

export default async function UniversitiesPage() {
  const [shell, sectionsRes, universitiesRes, destRes, statsRes] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("universities"),
    getActivePartnerUniversities(),
    getActiveDestinations(),
    getActiveStats(),
  ]);

  if (!shell.dbAvailable || !destRes.dbAvailable || !statsRes.dbAvailable) {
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
  const destinations = destRes.data;
  const statsMap = indexStats(statsRes.data);
  const { contact } = shell;

  const universitiesStat = statsMap.universities ?? {
    value: 500,
    suffix: "+",
    label: "Partner Universities",
  };
  const countriesStat = statsMap.countries ?? { value: 8, suffix: "", label: "Countries" };

  const banner = sections.banner;
  const overview = sections.overview;
  const countryHeading = sections.country_heading;

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "University"}
        highlight={banner?.headingHighlight ?? "Partners"}
        subtitle={
          banner?.subtitle ??
          `Access guidance for ${universitiesStat.value}${universitiesStat.suffix} partner universities across ${countriesStat.value} international study destinations.`
        }
        crumbs={[{ label: "University Partners" }]}
        image={{
          src: banner?.imageUrl ?? MEDIA_DEFAULTS.universityCampus,
          alt: banner?.imageAlt ?? "University campus quad",
        }}
      />

      <section className="section-pad bg-white">
        <div className="container">
          {overview && (
            <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-line bg-surface shadow-card lg:grid-cols-2">
              <div className="relative min-h-[260px] bg-soft lg:min-h-[380px]">
                <Image
                  src={getOptimizedImageSrc(overview.imageUrl ?? MEDIA_DEFAULTS.universityCampus, "card")}
                  alt={overview.imageAlt ?? "Historic university campus architecture"}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-navy shadow-xs">
                  <Building2 className="h-4 w-4 text-brand-red" aria-hidden="true" />
                  {overview.eyebrow ??
                    `${universitiesStat.value}${universitiesStat.suffix} ${universitiesStat.label}`}
                </span>
                <h2 className="mt-4 !text-3xl !font-light md:!text-4xl">
                  {overview.headingBefore ?? "Matching Your Profile With the"}{" "}
                  <span className="font-accent font-bold">
                    {overview.headingHighlight ?? "Right Institution"}
                  </span>
                </h2>
                <p className="mt-4 leading-relaxed text-body">
                  {overview.body ??
                    `CANBROAD guides students into ${universitiesStat.value}+ partner universities across ${countriesStat.value} countries. Rather than publishing an unverified directory, our academic advisers curate university shortlists tailored to your qualifications, study area, budget and career goals.`}
                </p>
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

              <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
              </div>
            </div>
          )}

          {/* Destination-based university access (shown when no individual partner records are published yet) */}
          {partnerUniversities.length === 0 && (
            <div className="mt-16 md:mt-24">
              <Reveal>
                <SectionHeading
                  eyebrow={countryHeading?.eyebrow ?? "By Country"}
                  before={countryHeading?.headingBefore ?? "Explore Destinations With"}
                  highlight={countryHeading?.headingHighlight ?? "Partner"}
                  after={countryHeading?.headingAfter ?? "Universities"}
                  description={
                    countryHeading?.subtitle ??
                    "Choose a study destination to explore country-specific academic benefits or request a university shortlist."
                  }
                />
              </Reveal>

              <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {destinations.map((dest, i) => (
                  <Reveal key={dest.slug} delay={i * 50}>
                    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                      <div className="relative h-44 bg-soft">
                        <Image
                          src={getOptimizedImageSrc(dest.image.src, "card")}
                          alt={dest.image.alt}
                          fill
                          sizes="(min-width: 1024px) 25vw, 50vw"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center gap-2 text-navy">
                          <Globe className="h-4 w-4 text-brand-red" aria-hidden="true" />
                          <h3 className="!text-xl !font-medium text-navy-deep">{dest.name}</h3>
                        </div>
                        <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted">
                          {dest.summary}
                        </p>
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-2">
                          <Link
                            href={`/destinations/${dest.slug}`}
                            className="inline-flex min-h-11 items-center gap-1 py-2 text-sm font-medium text-navy hover:text-brand-red"
                          >
                            Country Guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                          <Link
                            href={`/contact?destination=${encodeURIComponent(dest.name)}#enquiry`}
                            className="inline-flex min-h-11 items-center px-2 py-2 text-sm font-medium text-brand-red hover:underline"
                          >
                            Enquire
                          </Link>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
