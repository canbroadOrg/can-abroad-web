import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Phone } from "lucide-react";
import { buildMetadata } from "@/lib/metadata";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import {
  getActiveServiceSlugs,
  getActiveServices,
  getServiceBySlug,
} from "@/lib/queries/services";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveStudyLevels } from "@/lib/queries/courses";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ButtonAnchor } from "@/components/ui/Button";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { DetailPageSkeleton } from "@/components/ui/PublicSkeletons";

export async function generateStaticParams() {
  const slugs = await getActiveServiceSlugs();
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
  const [{ data: service, dbAvailable }, settingsRes] = await Promise.all([
    getServiceBySlug(slug),
    getPublicSiteSettings(),
  ]);
  if (!dbAvailable || !settingsRes.dbAvailable) {
    return {
      title: "Service Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }
  if (!service) return {};
  return buildMetadata({
    title: service.seoTitle || service.title,
    description: service.seoDescription || service.description,
    path: `/services/${service.slug}`,
    image: service.image.src,
    imageAlt: service.image.alt,
    siteName: settingsRes.data?.companyName || undefined,
    locale: settingsRes.data?.locale || undefined,
    siteUrl: settingsRes.data?.siteUrl || undefined,
  });
}

async function ServiceDetailContent({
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
  const [svcRes, allSvcRes, destRes, levelsRes, shell] = await Promise.all([
    getServiceBySlug(slug),
    getActiveServices(),
    getActiveDestinations(),
    getActiveStudyLevels(),
    getPublicShellData(),
  ]);

  if (!svcRes.dbAvailable || !allSvcRes.dbAvailable || !destRes.dbAvailable || !levelsRes.dbAvailable || !shell.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const service = svcRes.data;
  if (!service) notFound();

  const highlights = service.highlights ?? [];
  const otherServices = allSvcRes.data.filter((s) => s.slug !== service.slug);
  const { contact } = shell;

  return (
    <>
      <PageBanner
        highlight={service.title}
        subtitle="Personalised study abroad support from CANBROAD's experienced advising team."
        crumbs={[{ label: "Our Services", href: "/services" }, { label: service.shortTitle }]}
      />

      <section className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
            <div>
              <div className="relative h-64 w-full overflow-hidden rounded-3xl border border-line bg-surface p-6 md:h-80">
                <Image
                  src={getOptimizedImageSrc(service.image.src, "hero")}
                  alt={service.image.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  className="object-contain p-4"
                />
              </div>

              <h2 className="mt-8 !text-2xl !font-medium text-navy-deep md:!text-3xl">
                About This Service
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-body">{service.description}</p>

              {highlights.length > 0 && (
                <div className="mt-8 rounded-3xl border border-line bg-surface p-6 md:p-8">
                  <h3 className="!text-xl !font-medium text-navy-deep md:!text-2xl">
                    What This Support Covers
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {highlights.map((item, idx) => (
                      <li key={item.id ?? idx} className="flex items-start gap-3 text-body">
                        <CheckCircle2
                          className="mt-1 h-5 w-5 shrink-0 text-brand-red"
                          aria-hidden="true"
                        />
                        <span>{item.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-8 rounded-3xl border border-line bg-white p-6 shadow-card">
                <h3 className="!text-xl !font-medium text-navy-deep">Prefer to Talk Directly?</h3>
                <p className="mt-2 text-muted">
                  Call our counselling desk to speak about{" "}
                  {service.shortTitle.toLowerCase()}.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ButtonAnchor href={contact.primaryTel} variant="primary" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {contact.primaryDisplay}
                  </ButtonAnchor>
                  <ButtonAnchor href={contact.secondaryTel} variant="outline" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {contact.secondaryDisplay}
                  </ButtonAnchor>
                </div>
              </div>
            </div>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-3xl border border-line bg-surface p-6 shadow-card md:p-8">
                <h3 className="!text-2xl !font-medium text-navy-deep">
                  Request {service.shortTitle}
                </h3>
                <p className="mt-1 mb-6 text-sm text-muted">
                  Share your details and our team will connect with you regarding {service.title}.
                </p>
                <EnquiryForm
                  source={`service-${service.slug}`}
                  destinationsList={destRes.data.map((d) => ({ slug: d.slug, name: d.name }))}
                  studyLevelsList={levelsRes.data.map((l) => l.name)}
                  contact={contact}
                />
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="section-pad bg-surface">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-line pb-5">
            <h2 className="!text-3xl !font-light md:!text-4xl">Other CANBROAD Services</h2>
            <Link
              href="/services"
              className="inline-flex min-h-11 items-center py-2 font-medium text-navy hover:text-brand-red"
            >
              All Services &rarr;
            </Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {otherServices.map((o) => (
              <Link
                key={o.slug}
                href={`/services/${o.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-line bg-white p-6 shadow-card transition hover:-translate-y-1 hover:shadow-lift"
              >
                <div>
                  <h3 className="!text-xl !font-medium text-navy-deep group-hover:text-navy">
                    {o.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm text-muted">{o.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-red">
                  Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default function ServiceDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailPageSkeleton />}>
      <ServiceDetailContent params={props.params} />
    </Suspense>
  );
}
