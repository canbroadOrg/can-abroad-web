import Image from "next/image";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { contact, mapsSearchUrl } from "@/config/site";
import { whatsappLink } from "@/lib/contact";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { WhatsAppIcon } from "@/components/ui/icons";

export function OfficeContactSection() {
  return (
    <section id="office-contact" className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow="Visit or Reach Out"
            before="Our"
            highlight="Calicut"
            after="Counselling Centre"
            description="Visit our office in Chakkorathukulam, Calicut, or request a callback from a CANBROAD adviser."
          />
        </Reveal>

        <div className="mt-12 grid items-stretch gap-8 md:mt-20 lg:grid-cols-2 lg:gap-10">
          {/* Verified Calicut Office Card (mirrors Sterling Experience Centre card) */}
          <Reveal direction="left">
            <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
              <div>
                <div className="grid sm:grid-cols-[0.95fr_1.4fr]">
                  <div className="relative min-h-56 bg-soft">
                    <Image
                      src="/images/offices/counselling.jpg"
                      alt="Inside the CANBROAD counselling office in Calicut"
                      fill
                      sizes="(min-width: 1024px) 24vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6 md:p-8">
                    <p className="text-sm font-medium tracking-wider text-brand-red uppercase">
                      Chakkorathukulam
                    </p>
                    <h3 className="mt-1 !text-2xl !font-normal text-navy-deep md:!text-3xl">
                      Calicut Office
                    </h3>
                    <address className="mt-3 text-base leading-relaxed text-body not-italic">
                      <span className="font-medium text-navy-deep">{contact.address.name}</span>
                      {contact.address.lines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </address>
                  </div>
                </div>

                <div className="grid grid-cols-1 border-y border-line sm:grid-cols-2">
                  <a
                    href={mapsSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center justify-center gap-2 bg-navy px-4 py-3.5 text-base font-normal text-white transition-colors hover:bg-navy-deep md:py-4 md:text-lg"
                  >
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Show in Map
                  </a>
                  <a
                    href={whatsappLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center justify-center gap-2 bg-brand-red px-4 py-3.5 text-base font-normal text-white transition-colors hover:bg-brand-red-dark md:py-4 md:text-lg"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    Chat on WhatsApp
                    <ArrowRight className="hidden h-4 w-4 sm:inline" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="grid gap-5 p-6 sm:grid-cols-2 md:p-8">
                <div>
                  <p className="text-xs font-medium tracking-wider text-muted uppercase">
                    Direct Phone Numbers
                  </p>
                  <div className="mt-2 space-y-1">
                    <a
                      href={contact.primary.tel}
                      className="flex min-h-11 items-center gap-2 text-base font-medium text-navy-deep hover:text-brand-red"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-brand-red" aria-hidden="true" />
                      <span>{contact.primary.display} (Primary)</span>
                    </a>
                    <a
                      href={contact.secondary.tel}
                      className="flex min-h-11 items-center gap-2 text-base text-body hover:text-navy"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                      <span>{contact.secondary.display}</span>
                    </a>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium tracking-wider text-muted uppercase">Email</p>
                  <a
                    href={`mailto:${contact.email}`}
                    className="mt-2 flex min-h-11 items-center gap-2 break-all text-base font-medium text-navy-deep hover:text-brand-red sm:break-words"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                    <span>{contact.email}</span>
                  </a>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Direct Enquiry Form */}
          <Reveal direction="right">
            <div className="h-full rounded-3xl border border-line bg-white p-6 shadow-card md:p-8">
              <h3 className="!text-2xl !font-medium text-navy-deep">Need a Call Back?</h3>
              <p className="mt-1 mb-6 text-base text-muted">
                Share your details and preferred destination to start your counselling conversation.
              </p>
              <EnquiryForm source="homepage-contact" />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
