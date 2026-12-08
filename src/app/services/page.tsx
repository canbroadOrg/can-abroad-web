import type { Metadata } from "next";
import Image from "next/image";
import { Phone } from "lucide-react";
import { contact } from "@/config/site";
import { services } from "@/data/services";
import { getStat } from "@/data/stats";
import { whatsappLink } from "@/lib/contact";
import { buildMetadata } from "@/lib/metadata";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = buildMetadata({
  title: "Our Services",
  description:
    "Explore CANBROAD's five overseas education services: Course Advice, Study Abroad Counselling, University / College Application Processing, Visa Application Assistance and Accommodation Assistance.",
  path: "/services",
  image: "/images/offices/counselling.jpg",
});

export default function ServicesPage() {
  const universities = getStat("universities");
  const countries = getStat("countries");
  const admissions = getStat("admissions");

  return (
    <>
      <PageBanner
        before="Our"
        highlight="Services"
        subtitle="Thorough and ongoing support from initial course advice to university applications, visa assistance and accommodation."
        crumbs={[{ label: "Our Services" }]}
        image={{
          src: "/images/offices/counselling.jpg",
          alt: "CANBROAD counsellor assisting a student",
        }}
      />

      {/* Overlapping dark navy summary strip (mirrors Sterling /essential-support) */}
      <div className="bg-white pt-6">
        <div className="container">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 rounded-3xl bg-navy-deep px-8 py-8 text-white shadow-lift md:grid-cols-3 md:gap-10 md:px-12 md:py-10">
            <div>
              <p className="font-accent text-3xl font-bold">{universities.value}+</p>
              <p className="mt-1 text-lg text-white/80">Partner Universities</p>
            </div>
            <div>
              <p className="font-accent text-3xl font-bold">{countries.value} Countries</p>
              <p className="mt-1 text-lg text-white/80">Global Study Destinations</p>
            </div>
            <div>
              <p className="font-accent text-3xl font-bold">{admissions.value}+ Admissions</p>
              <p className="mt-1 text-lg text-white/80">Since April 2021</p>
            </div>
          </div>
        </div>
      </div>

      {/* All 5 CANBROAD Services */}
      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Canbroad Provides"
              before="End-to-End"
              highlight="Support"
              description="Each stage of your international education plan is handled by dedicated CANBROAD advisers."
            />
          </Reveal>

          <div className="mx-auto mt-12 grid max-w-6xl grid-cols-1 gap-8 md:mt-16 md:grid-cols-2">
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
                    Need Advice?
                  </span>
                  <h3 className="mt-4 !text-2xl !font-medium !text-white md:!text-3xl">
                    Not Sure Which Service to Start With?
                  </h3>
                  <p className="mt-3 text-white/85">
                    Start with a free Study Abroad Counselling session and our team will map out
                    your course, applications, visa and housing step by step.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonLink href="/contact#enquiry" variant="accent" size="md">
                    Book Free Counselling
                  </ButtonLink>
                  <ButtonAnchor href={contact.primary.tel} variant="light" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call Hotline
                  </ButtonAnchor>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Bottom CTA panel (mirrors Sterling /essential-support bottom split) */}
      <section className="section-pad bg-surface">
        <div className="container">
          <div className="mx-auto grid max-w-5xl items-center gap-8 rounded-3xl border border-line bg-white p-6 shadow-card md:grid-cols-[1.2fr_0.9fr] md:p-12">
            <div>
              <h2 className="!text-3xl !font-light md:!text-4xl">
                Need to Know <span className="font-accent font-bold">How We Help?</span>
              </h2>
              <p className="mt-4 text-body">
                Reach out to our Calicut office directly by phone or WhatsApp for straightforward
                advice on eligibility, intakes and documentation.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonAnchor href={contact.primary.tel} variant="primary" size="md">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  Call Us
                </ButtonAnchor>
                <ButtonAnchor
                  href={whatsappLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="accent"
                  size="md"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  Drop a Text
                </ButtonAnchor>
              </div>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-soft">
              <Image
                src="/images/hero/graduation.jpg"
                alt="Happy graduates celebrating academic success"
                fill
                sizes="(min-width: 768px) 40vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
