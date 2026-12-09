import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { ButtonAnchor } from "@/components/ui/Button";
import { WhatsAppIcon, YouTubeIcon } from "@/components/ui/icons";
import { FooterAccordion, type FooterAccordionGroup } from "@/components/layout/FooterAccordion";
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

function LinkColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h2 className="mb-4 !text-lg !font-medium tracking-wide text-white md:!text-xl">{title}</h2>
      <ul className="space-y-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="inline-block py-0.5 text-[0.95rem] text-white/75 transition-colors duration-200 hover:text-white"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BrandSocialRow({ contact }: { contact: PublicContactBundle }) {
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
    <div className="mt-5 flex flex-wrap items-center gap-3">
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
  footerLinks: {
    explore: { label: string; href: string }[];
    destinations: { label: string; href: string }[];
    services: { label: string; href: string }[];
  };
  settings: PublicSiteSettings;
  contact: PublicContactBundle;
}

export function Footer({ footerLinks, settings, contact }: FooterProps) {
  const mobileGroups: FooterAccordionGroup[] = [
    { id: "explore", title: "Explore", links: footerLinks.explore },
    { id: "destinations", title: "Study Destinations", links: footerLinks.destinations },
    { id: "services", title: "Our Services", links: footerLinks.services },
    { id: "contact", title: "Contact Information", kind: "contact" },
  ];

  return (
    <footer className="relative overflow-hidden bg-navy-deep text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full border-[48px] border-white/[0.03]"
      />

      <div className="container relative pt-10 md:pt-16">
        {/* ======================== MOBILE FOOTER (< md) ======================== */}
        <div className="md:hidden">
          <div className="pb-8">
            <Link href="/" aria-label={`${settings.companyName} - home`} className="inline-block">
              <Image
                src="/images/branding/canbroad-logo-white.png"
                alt={settings.companyName}
                width={757}
                height={603}
                className="h-20 w-auto"
              />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              {settings.footerAboutText}
            </p>
            <BrandSocialRow contact={contact} />
          </div>

          <FooterAccordion groups={mobileGroups} contact={contact} />
        </div>

        {/* ======================== DESKTOP / TABLET FOOTER (>= md) ======================== */}
        <div className="hidden md:block">
          {/* Primary contact row (Phone / Email / Office) */}
          <div className="grid gap-8 border-b border-white/15 pb-10 md:grid-cols-2 lg:grid-cols-3 lg:gap-10 lg:pb-12">
            <div className="flex gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="mb-2 !text-2xl !font-normal text-white lg:!text-[1.75rem]">Phone</h2>
                <p className="text-base leading-7 text-white/90 lg:text-lg lg:leading-8">
                  {contact.primaryDisplay && (
                    <a href={contact.primaryTel} className="hover:text-white hover:underline">
                      {contact.primaryDisplay}
                    </a>
                  )}
                  {contact.secondaryDisplay && (
                    <>
                      <br />
                      <a href={contact.secondaryTel} className="hover:text-white hover:underline">
                        {contact.secondaryDisplay}
                      </a>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="mb-2 !text-2xl !font-normal text-white lg:!text-[1.75rem]">Email</h2>
                <p className="text-base leading-7 break-words text-white/90 lg:text-lg lg:leading-8">
                  {contact.email && (
                    <a href={`mailto:${contact.email}`} className="hover:text-white hover:underline">
                      {contact.email}
                    </a>
                  )}
                </p>
              </div>
            </div>

            <div className="flex gap-4 md:col-span-2 lg:col-span-1">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="mb-2 !text-2xl !font-normal text-white lg:!text-[1.75rem]">
                  Visit Our Office
                </h2>
                <address className="text-base leading-7 text-white/90 not-italic lg:text-lg lg:leading-8">
                  <a
                    href={contact.mapsSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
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

          {/* Link columns: 3 balanced columns at md (768px-1023px), 4 columns at lg (1024px+) */}
          <div className="grid gap-10 py-10 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr] lg:py-12">
            <div className="md:col-span-3 lg:col-span-1">
              <Link href="/" aria-label={`${settings.companyName} - home`} className="inline-block">
                <Image
                  src="/images/branding/canbroad-logo-white.png"
                  alt={settings.companyName}
                  width={757}
                  height={603}
                  className="h-24 w-auto"
                />
              </Link>
              <p className="mt-5 max-w-sm text-[0.95rem] leading-relaxed text-white/75">
                {settings.footerAboutText}
              </p>
              <BrandSocialRow contact={contact} />
            </div>
            <LinkColumn title="Explore" links={footerLinks.explore} />
            <LinkColumn title="Study Destinations" links={footerLinks.destinations} />
            <LinkColumn title="Our Services" links={footerLinks.services} />
          </div>
        </div>
      </div>

      {/* Bottom copyright bar: centered on mobile, clear of floating buttons at every breakpoint */}
      <div className="border-t border-white/15 md:border-t">
        <div className="container flex flex-col items-center justify-between gap-2 pt-6 pb-20 text-center text-sm text-white/75 md:flex-row md:py-6 md:pr-24 md:text-left md:text-base lg:pr-28">
          <p>{settings.footerCopyrightText}</p>
          <p>{settings.footerBottomTagline}</p>
        </div>
      </div>
    </footer>
  );
}
