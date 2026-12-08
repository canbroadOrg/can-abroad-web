import type { Metadata } from "next";
import Image from "next/image";
import { CheckCircle2, Phone } from "lucide-react";
import { contact, siteConfig } from "@/config/site";
import { services } from "@/data/services";
import { stats } from "@/data/stats";
import { buildMetadata } from "@/lib/metadata";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = buildMetadata({
  title: "About Us",
  description:
    "Founded in April 2021, CANBROAD provides thorough and ongoing support throughout the study abroad experience — 500+ partner universities, 8 countries, 700+ admissions and 50+ team members.",
  path: "/about",
  image: "/images/hero/graduation.jpg",
});

export default function AboutPage() {
  return (
    <>
      <PageBanner
        before="About"
        highlight="CANBROAD"
        subtitle="A team committed to moulding ambitious students' aspirations and guiding them toward academic success since April 2021."
        crumbs={[{ label: "About Us" }]}
        image={{
          src: "/images/hero/graduation.jpg",
          alt: "International students celebrating graduation",
        }}
        imagePosition="50% 45%"
      />

      {/* Full-width feature photo directly beneath banner (mirrors Sterling /about-us) */}
      <section className="bg-white pt-8 pb-0">
        <div className="container">
          <div className="relative h-64 w-full overflow-hidden rounded-3xl border border-line shadow-card md:h-[400px]">
            <Image
              src="/images/offices/counselling.jpg"
              alt="CANBROAD adviser assisting a student with international education plans"
              fill
              priority
              sizes="(min-width: 1280px) 1280px, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Animated stats bar */}
      <section className="section-pad bg-white !pb-12">
        <div className="container">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-10 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.id} className="text-center">
                <p className="font-accent text-4xl font-bold text-navy-deep md:text-6xl">
                  <CountUp value={stat.value} suffix={stat.id === "countries" ? "" : "+"} />
                </p>
                <p className="mt-2 text-base font-medium text-navy md:text-lg">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verbatim CANBROAD story & structured overview */}
      <section className="section-pad bg-white !pt-6">
        <div className="container">
          <div className="mx-auto max-w-5xl">
            <Reveal>
              <SectionHeading
                eyebrow="Who We Are"
                before="Welcome to"
                highlight="Canbroad"
                align="left"
              />
            </Reveal>

            <div className="mt-10 grid gap-6 md:grid-cols-2 md:gap-10">
              <Reveal delay={60}>
                <p className="text-lg leading-relaxed text-body md:text-xl">
                  Since its foundation in {siteConfig.foundedLabel}, our primary goal has been to
                  give students thorough and ongoing support throughout the study abroad experience.
                </p>
              </Reveal>
              <Reveal delay={120}>
                <p className="text-lg leading-relaxed text-body md:text-xl">
                  At Canbroad, we are committed to moulding ambitious students&rsquo; aspirations
                  and encouraging them to embark on a path of academic success and personal
                  development.
                </p>
              </Reveal>
              <Reveal delay={180}>
                <p className="text-lg leading-relaxed text-body md:text-xl">
                  As the market leader in comprehensive study abroad solutions, we strive to be
                  your reliable partner in achieving your educational goals.
                </p>
              </Reveal>
              <Reveal delay={240}>
                <p className="text-lg leading-relaxed text-body md:text-xl">
                  From our Calicut office in Kerala, our 50+ team members connect students with
                  opportunities across 500+ partner universities in 8 leading study destinations.
                </p>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission band (mirrors Sterling yellow split block in CANBROAD navy) */}
      <section className="section-pad bg-navy-deep text-white">
        <div className="container">
          <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-2 md:gap-14">
            <Reveal direction="left">
              <h2 className="mb-5 font-accent !text-3xl !font-semibold !text-white md:!text-4xl">
                Our Goal
              </h2>
              <p className="text-lg leading-relaxed text-white/90 md:text-xl">
                To give students thorough and ongoing support throughout the study abroad
                experience — from selecting the right course and university to completing
                applications, visas and accommodation.
              </p>
            </Reveal>
            <Reveal direction="right">
              <h2 className="mb-5 font-accent !text-3xl !font-semibold !text-white md:!text-4xl">
                How We Support You
              </h2>
              <ul className="space-y-3">
                {services.map((s) => (
                  <li key={s.slug} className="flex items-start gap-3 text-lg text-white/90">
                    <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />
                    <span>{s.title}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Next steps */}
      <section className="section-pad bg-surface">
        <div className="container text-center">
          <Reveal>
            <SectionHeading
              eyebrow="Start Today"
              before="Speak With"
              highlight="CANBROAD"
              description="Visit our office in Chakkorathukulam, Calicut, or call our primary hotline to begin your study abroad plan."
            />
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <ButtonLink href="/contact#enquiry" variant="accent" size="lg">
                Request Free Counselling
              </ButtonLink>
              <ButtonAnchor href={contact.primary.tel} variant="primary" size="lg">
                <Phone className="h-5 w-5" aria-hidden="true" />
                Call {contact.primary.display}
              </ButtonAnchor>
              <ButtonLink href="/destinations" variant="outline" size="lg">
                Explore 8 Destinations
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
