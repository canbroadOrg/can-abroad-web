import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Calendar, CheckCircle2, Globe, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { buildMetadata } from "@/lib/metadata";
import {
  getActiveDestinationSlugs,
  getActiveDestinations,
  getDestinationBySlug,
} from "@/lib/queries/destinations";
import { getIntakeByDestinationSlug } from "@/lib/queries/intakes";
import { getActiveServices } from "@/lib/queries/services";
import { getActiveStudyAreas, getActiveStudyLevels } from "@/lib/queries/courses";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { getPrimaryOffice } from "@/lib/queries/offices";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { WhatsAppIcon } from "@/components/ui/icons";
import { DetailPageSkeleton } from "@/components/ui/PublicSkeletons";

export async function generateStaticParams() {
  const slugs = await getActiveDestinationSlugs();
  if (slugs.length === 0) return [{ slug: "__placeholder__" }];
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return {
      title: "Service Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }
  const { slug } = await params;
  const [{ data: dest, dbAvailable }, settingsRes] = await Promise.all([
    getDestinationBySlug(slug),
    getPublicSiteSettings(),
  ]);
  if (!dbAvailable || !settingsRes.dbAvailable) {
    return {
      title: "Service Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }
  if (!dest) return {};
  return buildMetadata({
    title: dest.seoTitle || `Study in ${dest.name}`,
    description: dest.seoDescription || dest.summary,
    path: `/destinations/${dest.slug}`,
    image: dest.image.src,
    imageAlt: dest.image.alt,
    siteName: settingsRes.data?.companyName || undefined,
    locale: settingsRes.data?.locale || undefined,
    siteUrl: settingsRes.data?.siteUrl || undefined,
  });
}

async function DestinationDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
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

  const { slug } = await params;
  const [destRes, allDestRes, intakeRes, servicesRes, levelsRes, areasRes, shell, officeRes] =
    await Promise.all([
      getDestinationBySlug(slug),
      getActiveDestinations(),
      getIntakeByDestinationSlug(slug),
      getActiveServices(),
      getActiveStudyLevels(),
      getActiveStudyAreas(),
      getPublicShellData(),
      getPrimaryOffice(),
    ]);

  if (
    !destRes.dbAvailable ||
    !allDestRes.dbAvailable ||
    !intakeRes.dbAvailable ||
    !servicesRes.dbAvailable ||
    !levelsRes.dbAvailable ||
    !areasRes.dbAvailable ||
    !shell.dbAvailable ||
    !officeRes.dbAvailable
  ) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const dest = destRes.data;
  if (!dest) notFound();

  const intake = intakeRes.data;
  const others = allDestRes.data.filter((d) => d.slug !== dest.slug).slice(0, 4);
  const services = servicesRes.data;
  const studyLevels = levelsRes.data.map((l) => l.name);
  const studyAreas = areasRes.data;
  const { settings, contact } = shell;
  const office = officeRes.data;
  const officeSidebarImage = office?.image.src ?? "";
  const officeSidebarAlt = office?.image.alt ?? "";
  const whatsappHref = buildWhatsappLink(
    contact.whatsappUrl,
    `Hello CANBROAD, I would like guidance for studying in ${dest.name}.`,
  );

  return (
    <>
      {/* Hero image + overlapping summary card */}
      <section className="relative bg-white pb-10 sm:pb-12">
        <div className="relative h-[280px] w-full overflow-hidden bg-navy-deep sm:h-[340px] md:h-[420px]">
          <Image
            src={getOptimizedImageSrc(dest.image.src, "hero")}
            alt={dest.image.alt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-navy-ink/80 via-navy-ink/40 to-navy-ink/50"
          />
        </div>

        <div className="relative z-10 container -mt-20 sm:-mt-28 md:-mt-32">
          <div className="mx-auto max-w-5xl rounded-3xl border border-line bg-surface p-5 shadow-lift sm:p-10">
            <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-navy">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/destinations" className="hover:text-navy">
                    Study Destinations
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="font-medium text-navy-deep" aria-current="page">
                  {dest.name}
                </li>
              </ol>
            </nav>

            <h1 className="font-accent !text-3xl !font-bold text-navy-deep md:!text-5xl">
              {dest.name}
            </h1>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-body md:text-lg">
              {dest.summary}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 min-[420px]:grid-cols-2 sm:mt-8 sm:grid-cols-4 sm:gap-5 sm:pt-6">
              <div>
                <p className="font-accent text-sm font-semibold text-navy uppercase">Capital</p>
                <p className="mt-1 text-base font-normal text-navy-deep md:text-lg">
                  {dest.facts.capital}
                </p>
              </div>
              <div>
                <p className="font-accent text-sm font-semibold text-navy uppercase">Language</p>
                <p className="mt-1 text-base font-normal text-navy-deep md:text-lg">
                  {dest.facts.language}
                </p>
              </div>
              <div>
                <p className="font-accent text-sm font-semibold text-navy uppercase">Currency</p>
                <p className="mt-1 text-base font-normal text-navy-deep md:text-lg">
                  {dest.facts.currency}
                </p>
              </div>
              {intake && (
                <div>
                  <p className="font-accent text-sm font-semibold text-brand-red uppercase">
                    Indicative Intakes
                  </p>
                  <p className="mt-1 text-base font-normal text-navy-deep md:text-lg">
                    {intake.seasons}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Guide Content + Sticky Enquiry Sidebar */}
      <section className="section-pad bg-white !pt-6">
        <div className="container">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,0.85fr)] lg:gap-12">
            <div>
              <h2 className="border-b-2 border-line pb-5 !text-2xl !font-normal text-navy-deep md:!text-4xl">
                {dest.article.title}
              </h2>

              <div className="mt-8 space-y-8">
                {dest.article.sections.map((sec, idx) => (
                  <article
                    key={sec.id ?? `${sec.heading}-${idx}`}
                    className="border-b border-line pb-7 last:border-b-0"
                  >
                    <h3 className="mb-3 !text-xl !font-medium text-navy md:!text-2xl">
                      {sec.heading}
                    </h3>
                    <p className="leading-relaxed text-body">{sec.body}</p>
                  </article>
                ))}
              </div>
            </div>

            <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
              {/* Enquiry CTA box */}
              <div className="overflow-hidden rounded-3xl border border-line bg-navy-deep text-white shadow-lift">
                {officeSidebarImage && (
                  <div className="relative h-44">
                    <Image
                      src={getOptimizedImageSrc(officeSidebarImage, "card")}
                      alt={officeSidebarAlt}
                      fill
                      sizes="400px"
                      className="object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-navy-deep via-navy-deep/40 to-transparent"
                    />
                  </div>
                )}
                <div className="p-6">
                  <h3 className="!text-2xl !font-light !text-white">
                    Planning to Study in {dest.name}?
                  </h3>
                  <p className="mt-2 text-sm text-white/80">
                    Connect with a CANBROAD counsellor for university shortlisting, application
                    processing and visa guidance.
                  </p>
                  <div className="mt-5 space-y-3">
                    <ButtonLink
                      href={`/contact?destination=${encodeURIComponent(dest.name)}#enquiry`}
                      variant="accent"
                      size="md"
                      className="w-full"
                    >
                      Enquire for {dest.name}
                    </ButtonLink>
                    <ButtonAnchor href={contact.primaryTel} variant="light" size="md" className="w-full">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Call {contact.primaryDisplay}
                    </ButtonAnchor>
                    <ButtonAnchor
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="outline-light"
                      size="md"
                      className="w-full"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      WhatsApp Us
                    </ButtonAnchor>
                  </div>
                </div>
              </div>

              {/* Supported Study Levels & Areas */}
              <div className="rounded-3xl border border-line bg-surface p-6">
                <h3 className="flex items-center gap-2 !text-xl !font-medium text-navy-deep">
                  <Globe className="h-5 w-5 text-navy" aria-hidden="true" />
                  Programmes &amp; Levels
                </h3>
                <p className="mt-2 text-sm text-muted">
                  Levels: {studyLevels.join(" · ")}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {studyAreas.map((a) => (
                    <Link
                      key={a.slug}
                      href={`/courses?area=${a.slug}`}
                      className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 py-1.5 text-sm text-navy-deep transition hover:border-navy hover:bg-navy hover:text-white"
                    >
                      {a.label}
                    </Link>
                  ))}
                </div>

                {intake && (
                  <p className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-xs text-muted">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                    <span>{intake.disclaimer || settings.intakeDisclaimer}</span>
                  </p>
                )}
              </div>

              {/* Related Services */}
              <div className="rounded-3xl border border-line bg-white p-6">
                <h3 className="!text-xl !font-medium text-navy-deep">CANBROAD Support Services</h3>
                <ul className="mt-4 space-y-1">
                  {services.map((s) => (
                    <li key={s.slug}>
                      <Link
                        href={`/services/${s.slug}`}
                        className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm text-body hover:text-navy"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-brand-red"
                            aria-hidden="true"
                          />
                          {s.shortTitle}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Explore More Destinations */}
      <section className="section-pad bg-surface">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-line pb-5">
            <h2 className="!text-3xl !font-light md:!text-4xl">Explore More Destinations</h2>
            <Link
              href="/destinations"
              className="inline-flex min-h-11 items-center py-2 font-medium text-navy hover:text-brand-red"
            >
              View All {allDestRes.data.length} Destinations &rarr;
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {others.map((o) => (
              <DestinationCard key={o.slug} destination={o} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default function DestinationDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailPageSkeleton />}>
      <DestinationDetailContent params={props.params} />
    </Suspense>
  );
}
