import { Mail, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { ButtonAnchor } from "@/components/ui/Button";
import { WhatsAppIcon, YouTubeIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { PublicContactBundle, PublicSiteSettings } from "@/types";

interface HotlineBarProps {
  settings: PublicSiteSettings;
  contact: PublicContactBundle;
}

/** Dark call-to-action strip shown above the footer on every page (as in the reference). */
export function HotlineBar({ settings, contact }: HotlineBarProps) {
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  return (
    <div className="bg-navy-ink">
      <div className="container flex flex-col items-center justify-between gap-4 py-5 lg:flex-row lg:py-6">
        <p className="text-center text-base font-light text-white md:text-2xl lg:text-left xl:text-3xl">
          <span className="font-accent font-semibold">{settings.hotlineHeadlinePrefix}</span>{" "}
          {settings.hotlineHeadlineSuffix}
        </p>
        <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row lg:shrink-0">
          <ButtonAnchor href={contact.primaryTel} variant="accent" size="md" className="md:!px-6">
            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
            Direct Hotline
          </ButtonAnchor>
          <ButtonAnchor
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            variant="outline-light"
            size="md"
            className="md:!px-6"
          >
            <WhatsAppIcon className="h-5 w-5 shrink-0" />
            WhatsApp Us
          </ButtonAnchor>
        </div>
      </div>
    </div>
  );
}

function BrandSocialRow({
  contact,
  className,
}: {
  contact: PublicContactBundle;
  className?: string;
}) {
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  const verifiedChannels = [
    contact.primaryDisplay
      ? {
          label: `Call CANBROAD on ${contact.primaryDisplay}`,
          href: contact.primaryTel,
          Icon: Phone,
          external: false,
        }
      : null,
    {
      label: "Chat with CANBROAD on WhatsApp",
      href: whatsappHref,
      Icon: WhatsAppIcon,
      external: true,
    },
    contact.email
      ? {
          label: `Email CANBROAD at ${contact.email}`,
          href: `mailto:${contact.email}`,
          Icon: Mail,
          external: false,
        }
      : null,
    contact.tourWatchUrl && contact.tourWatchUrl !== "#"
      ? {
          label: "Watch CANBROAD overview on YouTube",
          href: contact.tourWatchUrl,
          Icon: YouTubeIcon,
          external: true,
        }
      : null,
  ].filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-3", className)}>
      {verifiedChannels.map(({ label, href, Icon, external }) => (
        <a
          key={label}
          href={href}
          aria-label={label}
          title={label}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors duration-200 hover:border-brand-red hover:bg-brand-red"
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

interface FooterProps {
  footerLinks?: {
    explore: { label: string; href: string }[];
    destinations: { label: string; href: string }[];
    services: { label: string; href: string }[];
  };
  settings: PublicSiteSettings;
  contact: PublicContactBundle;
}

export function Footer({ settings, contact }: FooterProps) {
  return (
    <footer className="bg-navy-deep text-white">
      {/* Section A: Compact 3-column contact row */}
      <div className="container py-8 md:py-10">
        <div className="grid grid-cols-1 gap-7 md:grid-cols-[1fr_1fr_1.45fr] md:gap-8 lg:gap-12">
          <div>
            <h2 className="mb-1.5 !text-lg !font-medium text-white md:!text-xl">Phone</h2>
            <p className="text-sm leading-relaxed text-white/90 md:text-[0.95rem]">
              {contact.primaryDisplay && (
                <a
                  href={contact.primaryTel}
                  className="inline-flex min-h-8 items-center hover:text-white hover:underline"
                >
                  {contact.primaryDisplay}
                </a>
              )}
              {contact.secondaryDisplay && (
                <>
                  <br />
                  <a
                    href={contact.secondaryTel}
                    className="inline-flex min-h-8 items-center hover:text-white hover:underline"
                  >
                    {contact.secondaryDisplay}
                  </a>
                </>
              )}
            </p>
          </div>

          <div className="min-w-0">
            <h2 className="mb-1.5 !text-lg !font-medium text-white md:!text-xl">Email</h2>
            <p className="text-sm leading-relaxed break-words text-white/90 md:text-[0.95rem]">
              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex min-h-8 items-center hover:text-white hover:underline"
                >
                  {contact.email}
                </a>
              )}
            </p>
          </div>

          <div>
            <h2 className="mb-1.5 !text-lg !font-medium text-white md:!text-xl">
              Visit Our Office
            </h2>
            <address className="text-sm leading-relaxed text-white/90 not-italic md:text-[0.95rem]">
              <a
                href={contact.mapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline"
              >
                {contact.officeName}
                {contact.officeLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </a>
            </address>
          </div>
        </div>
      </div>

      {/* Section B: Thin dividers & centered social/contact icons */}
      <div className="border-y border-white/15 py-4">
        <div className="container">
          <BrandSocialRow contact={contact} />
        </div>
      </div>

      {/* Section C: Compact centered copyright line */}
      <div className="container pt-4 pb-20 text-center text-xs text-white/75 md:py-5 md:text-sm">
        <p>{settings.footerCopyrightText}</p>
      </div>
    </footer>
  );
}
