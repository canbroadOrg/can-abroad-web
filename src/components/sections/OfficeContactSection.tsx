import Image from "next/image";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { WhatsAppIcon } from "@/components/ui/icons";
import type {
  Destination,
  OfficeLocation,
  PageSectionRecord,
  PublicContactBundle,
} from "@/types";

interface OfficeContactSectionProps {
  section?: PageSectionRecord;
  office: OfficeLocation | null;
  contact: PublicContactBundle;
  destinations: Destination[];
  studyLevels: string[];
}

export function OfficeContactSection({
  section,
  office,
  contact,
  destinations,
  studyLevels,
}: OfficeContactSectionProps) {
  const eyebrow = section?.eyebrow ?? "Visit or Reach Out";
  const headingBefore = section?.headingBefore ?? "Our";
  const headingHighlight = section?.headingHighlight ?? "Calicut";
  const headingAfter = section?.headingAfter ?? "Counselling Centre";
  const subtitle =
    section?.subtitle ??
    "Visit our office in Chakkorathukulam, Calicut, or request a callback from a CANBROAD adviser.";
  const formTitle = section?.headingFull ?? "Need a Call Back?";
  const formSubtitle =
    section?.body ??
    "Share your details and preferred destination to start your counselling conversation.";

  const officeImage = office?.image.src ?? "/images/offices/counselling.jpg";
  const officeImageAlt = office?.image.alt ?? "Inside the CANBROAD counselling office in Calicut";
  const areaLabel = office?.areaLabel ?? "Chakkorathukulam";
  const officeTitle = office?.officeTitle ?? "Calicut Office";
  const officeName = office?.name ?? contact.officeName;
  const addressLines = office?.addressLines ?? contact.officeLines;
  const mapsUrl = office?.mapsSearchUrl ?? contact.mapsSearchUrl;
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  return (
    <section id="office-contact" className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            after={headingAfter}
            description={subtitle}
          />
        </Reveal>

        <div className="mt-12 grid items-stretch gap-8 md:mt-20 lg:grid-cols-2 lg:gap-10">
          {/* Verified Office Card */}
          <Reveal direction="left">
            <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
              <div>
                <div className="grid sm:grid-cols-[0.95fr_1.4fr]">
                  <div className="relative min-h-56 bg-soft">
                    <Image
                      src={getOptimizedImageSrc(officeImage, "card")}
                      alt={officeImageAlt}
                      fill
                      sizes="(min-width: 1024px) 24vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6 md:p-8">
                    <p className="text-sm font-medium tracking-wider text-brand-red uppercase">
                      {areaLabel}
                    </p>
                    <h3 className="mt-1 !text-2xl !font-normal text-navy-deep md:!text-3xl">
                      {officeTitle}
                    </h3>
                    <address className="mt-3 text-base leading-relaxed text-body not-italic">
                      <span className="font-medium text-navy-deep">{officeName}</span>
                      {addressLines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </address>
                  </div>
                </div>

                <div className="grid grid-cols-1 border-y border-line sm:grid-cols-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center justify-center gap-2 bg-navy px-4 py-3.5 text-base font-normal text-white transition-colors hover:bg-navy-deep md:py-4 md:text-lg"
                  >
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {section?.ctaPrimaryLabel ?? "Show in Map"}
                  </a>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center justify-center gap-2 bg-brand-red px-4 py-3.5 text-base font-normal text-white transition-colors hover:bg-brand-red-dark md:py-4 md:text-lg"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    {section?.ctaSecondaryLabel ?? "Chat on WhatsApp"}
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
                    {contact.primaryDisplay && (
                      <a
                        href={contact.primaryTel}
                        className="flex min-h-11 items-center gap-2 text-base font-medium text-navy-deep hover:text-brand-red"
                      >
                        <Phone className="h-4 w-4 shrink-0 text-brand-red" aria-hidden="true" />
                        <span>{contact.primaryDisplay} (Primary)</span>
                      </a>
                    )}
                    {contact.secondaryDisplay && (
                      <a
                        href={contact.secondaryTel}
                        className="flex min-h-11 items-center gap-2 text-base text-body hover:text-navy"
                      >
                        <Phone className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                        <span>{contact.secondaryDisplay}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium tracking-wider text-muted uppercase">Email</p>
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="mt-2 flex min-h-11 items-center gap-2 break-all text-base font-medium text-navy-deep hover:text-brand-red sm:break-words"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                      <span>{contact.email}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </Reveal>

          {/* Direct Enquiry Form */}
          <Reveal direction="right">
            <div className="h-full rounded-3xl border border-line bg-white p-6 shadow-card md:p-8">
              <h3 className="!text-2xl !font-medium text-navy-deep">{formTitle}</h3>
              <p className="mt-1 mb-6 text-base text-muted">{formSubtitle}</p>
              <EnquiryForm
                source="homepage-contact"
                destinationsList={destinations.map((d) => ({ slug: d.slug, name: d.name }))}
                studyLevelsList={studyLevels}
                contact={contact}
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
