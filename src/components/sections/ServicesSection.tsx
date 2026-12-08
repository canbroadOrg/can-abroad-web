import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { contact } from "@/config/site";
import { services } from "@/data/services";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function ServicesSection() {
  return (
    <section className="section-pad bg-surface">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow="Canbroad Provides"
            before="Expert"
            highlight="Guidance"
            after={"\nWith You at Every Step."}
            description="Comprehensive overseas education services covering every milestone from course selection to accommodation."
          />
        </Reveal>

        {/* Connected process ribbon mirroring Sterling's red timeline bar */}
        <div className="relative mt-12 md:mt-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-0 hidden h-1.5 w-full -translate-y-1/2 rounded-full bg-brand-red/75 lg:block"
          />

          <div className="relative z-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 md:gap-8">
            {services.map((service, i) => (
              <Reveal key={service.slug} delay={i * 70}>
                <ServiceCard service={service} index={i} variant="compact" />
              </Reveal>
            ))}

            {/* 6th card completes the 3x2 grid cleanly and gives a direct action */}
            <Reveal delay={services.length * 70}>
              <div className="flex h-full flex-col justify-between rounded-3xl bg-navy-deep p-8 text-white shadow-lift">
                <div>
                  <span className="inline-block rounded-full bg-brand-red px-3 py-1 text-xs font-medium tracking-wider uppercase">
                    Free Consultation
                  </span>
                  <h3 className="mt-5 !text-2xl !font-medium !text-white md:!text-[1.75rem]">
                    Ready to Plan Your Study Abroad Path?
                  </h3>
                  <p className="mt-3 text-white/80">
                    Speak directly with a CANBROAD counsellor for tailored course, university and visa
                    support.
                  </p>
                </div>

                <div className="mt-8 flex flex-col gap-3">
                  <ButtonAnchor href={contact.primary.tel} variant="accent" size="md" className="w-full">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                    Call {contact.primary.display}
                  </ButtonAnchor>
                  <Link
                    href="/services"
                    className="inline-flex items-center justify-center gap-2 py-2 text-sm font-medium text-white/90 hover:text-white"
                  >
                    Compare All 5 Services
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <ButtonLink href="/services" variant="primary" size="lg">
            View Full Service Details
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
