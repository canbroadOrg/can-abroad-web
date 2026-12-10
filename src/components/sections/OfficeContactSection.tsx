import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { getOptimizedImageSrc, MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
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
  /** All active offices; the layout grows automatically with the number of records. */
  offices?: OfficeLocation[];
  contact: PublicContactBundle;
  destinations: Destination[];
  studyLevels: string[];
}

interface OfficeCardData {
  key: string;
  areaLabel: string;
  title: string;
  name: string;
  addressLines: string[];
  mapsUrl: string;
  phone: string | null;
  phoneTel: string | null;
  image: string;
  imageAlt: string;
}

/** Subtle street-map style texture (CANBROAD blue at very low opacity). */
const MAP_TEXTURE = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='520' height='520' viewBox='0 0 520 520' fill='none' stroke='#202b78' stroke-opacity='0.07' stroke-width='16' stroke-linecap='round' stroke-linejoin='round'><path d='M-20 120 L140 90 L260 150 L420 110 L540 160'/><path d='M60 -20 L90 140 L60 300 L110 540'/><path d='M200 -20 L260 150 L230 330 L300 540'/><path d='M380 -20 L420 110 L400 280 L470 540'/><path d='M-20 330 L110 300 L230 330 L400 280 L540 320'/><path d='M-20 450 L180 430 L300 470 L540 440' stroke-width='10'/></svg>`,
)}")`;

function OfficeCard({ card, mapLabel, knowLabel }: { card: OfficeCardData; mapLabel: string; knowLabel: string }) {
  return (
    <article className="grid grid-cols-[36%_1fr] overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line">
      <div className="relative min-h-44 bg-soft">
        <Image
          src={getOptimizedImageSrc(card.image, "card")}
          alt={card.imageAlt}
          fill
          sizes="(min-width: 1024px) 18vw, 36vw"
          className="object-cover"
        />
      </div>
      <div className="min-w-0 p-4 sm:p-5">
        <p className="text-xs font-medium tracking-wider text-brand-red uppercase">{card.areaLabel}</p>
        <h3 className="mt-0.5 !text-xl !leading-snug !font-medium text-navy-deep sm:!text-2xl">
          {card.title}
        </h3>
        <address className="mt-2 text-sm leading-relaxed text-body not-italic">
          <span className="font-medium text-navy-deep">{card.name}</span>
          {card.addressLines.map((line) => (
            <span key={line} className="block text-muted">
              {line}
            </span>
          ))}
        </address>
        {card.phone && card.phoneTel && (
          <a
            href={card.phoneTel}
            className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-navy hover:text-brand-red"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {card.phone}
          </a>
        )}
      </div>

      <a
        href={card.mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-12 items-center justify-center gap-1.5 bg-navy-ink/85 px-2 text-center text-sm font-medium text-white transition-colors hover:bg-navy-ink"
      >
        <MapPin className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
        {mapLabel}
      </a>
      <Link
        href="/contact"
        className="flex min-h-12 items-center justify-center gap-2 bg-navy px-3 text-center text-sm font-medium text-white transition-colors hover:bg-navy-deep"
      >
        {knowLabel}
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </Link>
    </article>
  );
}

export function OfficeContactSection({
  section,
  office,
  offices = [],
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
  const mapLabel = section?.ctaPrimaryLabel ?? "Show in Map";
  const whatsappLabel = section?.ctaSecondaryLabel ?? "Chat on WhatsApp";
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  const records = offices.length > 0 ? offices : office ? [office] : [];
  const cards: OfficeCardData[] =
    records.length > 0
      ? records.map((o) => ({
          key: o.slug,
          areaLabel: o.areaLabel,
          title: o.officeTitle,
          name: o.name,
          addressLines: o.addressLines,
          mapsUrl: o.mapsSearchUrl,
          phone: o.phonePrimary,
          phoneTel: o.phonePrimary ? `tel:${o.phonePrimary.replace(/[^\d+]/g, "")}` : null,
          image: o.image.src,
          imageAlt: o.image.alt,
        }))
      : [
          {
            key: "primary",
            areaLabel: "Chakkorathukulam",
            title: "Calicut Office",
            name: contact.officeName,
            addressLines: contact.officeLines,
            mapsUrl: contact.mapsSearchUrl,
            phone: null,
            phoneTel: null,
            image: MEDIA_DEFAULTS.counsellingOffice,
            imageAlt: "Inside the CANBROAD counselling office in Calicut",
          },
        ];
  const multiple = cards.length > 1;

  return (
    <section
      id="office-contact"
      className="section-pad overflow-x-clip bg-soft"
      style={{ backgroundImage: MAP_TEXTURE, backgroundSize: "520px 520px" }}
    >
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

        <div className="mt-12 grid items-start gap-8 md:mt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          {/* Office / location cards + direct contact */}
          <div className="flex flex-col gap-5">
            {cards.map((card, i) => (
              <Reveal key={card.key} direction="left" delay={i * 70}>
                <OfficeCard card={card} mapLabel={mapLabel} knowLabel="Click here to Know more" />
              </Reveal>
            ))}

            <Reveal direction="left" delay={cards.length * 70}>
              <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium tracking-wider text-muted uppercase">
                      Direct Phone Numbers
                    </p>
                    <div className="mt-1 space-y-0.5">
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
                        className="mt-1 flex min-h-11 items-center gap-2 text-base font-medium break-all text-navy-deep hover:text-brand-red sm:break-words"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                        <span>{contact.email}</span>
                      </a>
                    )}
                  </div>
                </div>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-red px-4 py-3 text-base text-white transition-colors hover:bg-brand-red-dark"
                >
                  <WhatsAppIcon className="h-5 w-5 shrink-0" />
                  {whatsappLabel}
                  <ArrowRight className="hidden h-4 w-4 sm:inline" aria-hidden="true" />
                </a>
              </div>
            </Reveal>
          </div>

          {/* Direct Enquiry Form (unchanged behaviour) */}
          <Reveal direction="right" className={multiple ? "lg:sticky lg:top-24" : undefined}>
            <div className="rounded-3xl border border-line bg-white p-6 shadow-card md:p-8">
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
