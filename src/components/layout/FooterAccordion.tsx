"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { cn } from "@/lib/utils";
import type { PublicContactBundle } from "@/types";
import { WhatsAppIcon } from "@/components/ui/icons";

export interface FooterAccordionGroup {
  id: string;
  title: string;
  links?: { label: string; href: string }[];
  kind?: "links" | "contact";
}

interface FooterAccordionProps {
  groups: FooterAccordionGroup[];
  contact: PublicContactBundle;
}

/**
 * Mobile-only collapsible footer categories modelled on the TEEX mobile footer pattern.
 * Uses single-open behaviour, full-width 56px touch rows, rotating chevrons, thin dividers,
 * CSS-grid height transitions, and proper aria-expanded / aria-controls / inert attributes.
 */
export function FooterAccordion({ groups, contact }: FooterAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  const toggle = (id: string) => {
    setOpenId((curr) => (curr === id ? null : id));
  };

  return (
    <div className="border-t border-white/15 md:hidden">
      {groups.map((group) => {
        const isOpen = openId === group.id;
        const headingId = `footer-acc-btn-${group.id}`;
        const panelId = `footer-acc-panel-${group.id}`;

        return (
          <div key={group.id} className="border-b border-white/15">
            <h2 className="!m-0 !text-lg !font-medium !text-white">
              <button
                id={headingId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(group.id)}
                className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-base font-medium tracking-wide text-white transition-colors hover:text-white/90"
              >
                <span>{group.title}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-5 w-5 shrink-0 text-white/80 transition-transform duration-300 ease-out",
                    isOpen && "rotate-180 text-white",
                  )}
                />
              </button>
            </h2>

            <div
              id={panelId}
              role="region"
              aria-labelledby={headingId}
              inert={!isOpen}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                {group.kind === "contact" ? (
                  <div className="space-y-3 pb-5 text-sm text-white/85">
                    {contact.primaryDisplay && (
                      <div className="space-y-1">
                        <a
                          href={contact.primaryTel}
                          className="flex min-h-11 items-center gap-2.5 text-base font-medium text-white hover:underline"
                        >
                          <Phone className="h-4 w-4 shrink-0 text-brand-red" aria-hidden="true" />
                          <span>{contact.primaryDisplay} (Primary)</span>
                        </a>
                        {contact.secondaryDisplay && (
                          <a
                            href={contact.secondaryTel}
                            className="flex min-h-11 items-center gap-2.5 text-base text-white/85 hover:text-white hover:underline"
                          >
                            <Phone className="h-4 w-4 shrink-0 text-white/75" aria-hidden="true" />
                            <span>{contact.secondaryDisplay}</span>
                          </a>
                        )}
                      </div>
                    )}

                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-11 items-center gap-2.5 text-base text-white/85 hover:text-white hover:underline"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0 text-whatsapp" />
                      <span>WhatsApp Counselling</span>
                    </a>

                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        className="flex min-h-11 items-center gap-2.5 break-all text-base text-white/85 hover:text-white hover:underline"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-white/75" aria-hidden="true" />
                        <span>{contact.email}</span>
                      </a>
                    )}

                    {contact.officeLines.length > 0 && (
                      <div className="pt-1">
                        <address className="flex items-start gap-2.5 text-sm leading-relaxed text-white/80 not-italic">
                          <MapPin className="mt-1 h-4 w-4 shrink-0 text-white/75" aria-hidden="true" />
                          <span>
                            <strong className="block font-medium text-white">{contact.officeName}</strong>
                            {contact.officeLines.join(", ")}
                          </span>
                        </address>
                        <a
                          href={contact.mapsSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex min-h-11 items-center gap-1.5 pl-6 text-sm font-medium text-white underline underline-offset-4 hover:text-white/90"
                        >
                          <span>View Office on Map</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <ul className="space-y-0.5 pb-4">
                    {group.links?.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="flex min-h-11 items-center py-2 text-[0.95rem] text-white/80 transition-colors hover:text-white"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
