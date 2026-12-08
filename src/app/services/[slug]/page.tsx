import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Phone } from "lucide-react";
import { contact } from "@/config/site";
import { getService, services } from "@/data/services";
import { buildMetadata } from "@/lib/metadata";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ButtonAnchor } from "@/components/ui/Button";
import { PageBanner } from "@/components/ui/PageBanner";

const serviceHighlights: Record<string, string[]> = {
  "course-advice": [
    "Assessment of your academic qualifications and career direction",
    "Comparison of Undergraduate (UG) and Postgraduate (PG) options",
    "Guidance across all 8 CANBROAD study destinations",
  ],
  "study-abroad-counselling": [
    "One-to-one sessions to explore international education opportunities",
    "Clear roadmap covering timelines, entry rules and preparation",
    "Ongoing guidance from first inquiry through departure",
  ],
  "university-application-processing": [
    "Structured preparation and checking of application documents",
    "Streamlined submissions to shortlisted universities and colleges",
    "Coordinated follow-up until offer decisions arrive",
  ],
  "visa-application-assistance": [
    "Step-by-step guidance through complex visa requirements",
    "Document checklists and application review for accuracy",
    "Dedicated support aimed at a smooth visa process",
  ],
  "accommodation-assistance": [
    "Support identifying comfortable and convenient student housing",
    "Options suited to your study city and budget",
    "Practical settlement guidance before arrival",
  ],
};

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};
  return buildMetadata({
    title: service.title,
    description: service.description,
    path: `/services/${service.slug}`,
    image: service.image.src,
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const highlights = serviceHighlights[service.slug] ?? [];
  const otherServices = services.filter((s) => s.slug !== service.slug);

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
                  src={service.image.src}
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
                    {highlights.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-body">
                        <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-8 rounded-3xl border border-line bg-white p-6 shadow-card">
                <h3 className="!text-xl !font-medium text-navy-deep">Prefer to Talk Directly?</h3>
                <p className="mt-2 text-muted">
                  Call our Calicut counselling desk to speak about {service.shortTitle.toLowerCase()}.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ButtonAnchor href={contact.primary.tel} variant="primary" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {contact.primary.display}
                  </ButtonAnchor>
                  <ButtonAnchor href={contact.secondary.tel} variant="outline" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {contact.secondary.display}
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
                <EnquiryForm source={`service-${service.slug}`} />
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="section-pad bg-surface">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-line pb-5">
            <h2 className="!text-3xl !font-light md:!text-4xl">Other CANBROAD Services</h2>
            <Link href="/services" className="inline-flex min-h-11 items-center py-2 font-medium text-navy hover:text-brand-red">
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
