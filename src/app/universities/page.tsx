import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, Globe, Phone } from "lucide-react";
import { contact } from "@/config/site";
import { partnerUniversities } from "@/data/catalog";
import { destinations } from "@/data/destinations";
import { getStat } from "@/data/stats";
import { buildMetadata } from "@/lib/metadata";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = buildMetadata({
  title: "University Partners",
  description:
    "CANBROAD connects students with 500+ partner universities across 8 study destinations including the UK, Canada, France, Australia, USA, Germany, Switzerland and Poland.",
  path: "/universities",
  image: "/images/universities/campus.jpg",
});

export default function UniversitiesPage() {
  const universities = getStat("universities");
  const countries = getStat("countries");

  return (
    <>
      <PageBanner
        before="University"
        highlight="Partners"
        subtitle={`Access guidance for ${universities.value}+ partner universities across ${countries.value} international study destinations.`}
        crumbs={[{ label: "University Partners" }]}
        image={{
          src: "/images/universities/campus.jpg",
          alt: "University campus quad",
        }}
      />

      <section className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-line bg-surface shadow-card lg:grid-cols-2">
            <div className="relative min-h-[260px] bg-soft lg:min-h-[380px]">
              <Image
                src="/images/universities/campus.jpg"
                alt="Historic university campus architecture"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-navy shadow-xs">
                <Building2 className="h-4 w-4 text-brand-red" aria-hidden="true" />
                {universities.value}+ Partner Universities
              </span>
              <h2 className="mt-4 !text-3xl !font-light md:!text-4xl">
                Matching Your Profile With the{" "}
                <span className="font-accent font-bold">Right Institution</span>
              </h2>
              <p className="mt-4 leading-relaxed text-body">
                CANBROAD guides students into {universities.value}+ partner universities across{" "}
                {countries.value} countries. Rather than publishing an unverified directory, our
                academic advisers curate university shortlists tailored to your qualifications, study
                area, budget and career goals.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="/contact#enquiry" variant="accent" size="md">
                  Request University Shortlist
                </ButtonLink>
                <ButtonAnchor href={contact.primary.tel} variant="primary" size="md">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call {contact.primary.display}
                </ButtonAnchor>
              </div>
            </div>
          </div>

          {/* Destination-based university access */}
          <div className="mt-16 md:mt-24">
            <Reveal>
              <SectionHeading
                eyebrow="By Country"
                before="Explore Destinations With"
                highlight="Partner"
                after="Universities"
                description="Choose a study destination to explore country-specific academic benefits or request a university shortlist."
              />
            </Reveal>

            {partnerUniversities.length > 0 ? null : (
              <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {destinations.map((dest, i) => (
                  <Reveal key={dest.slug} delay={i * 50}>
                    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                      <div className="relative h-44 bg-soft">
                        <Image
                          src={dest.image.src}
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
            )}
          </div>
        </div>
      </section>
    </>
  );
}
