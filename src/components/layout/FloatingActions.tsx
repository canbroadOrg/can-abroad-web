"use client";

import { useEffect, useState } from "react";
import { ArrowUp, Mail, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { cn } from "@/lib/utils";
import type { PublicContactBundle } from "@/types";
import { WhatsAppIcon } from "@/components/ui/icons";

const fab =
  "flex h-11 w-11 items-center justify-center rounded-full text-white shadow-xl transition-all duration-200 hover:scale-[1.08] active:scale-95 focus-visible:outline-offset-4 md:h-12 md:w-12 lg:h-14 lg:w-14";

/**
 * Floating contact controls (WhatsApp, call / email) + back-to-top button.
 * Renders as a compact horizontal row at the bottom-right on mobile (< md) so it never
 * covers middle-right content or stacked footer accordion items, and as a vertical stack on md+.
 */
export function FloatingActions({ contact }: { contact: PublicContactBundle }) {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  return (
    <div className="pointer-events-none fixed right-3 bottom-3 z-40 flex flex-row items-center gap-2.5 md:right-5 md:bottom-5 md:flex-col md:items-end md:gap-3">
      <button
        type="button"
        aria-label="Back to top"
        title="Back to top"
        tabIndex={showTop ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={cn(
          fab,
          "bg-navy hover:bg-navy-deep",
          showTop
            ? "pointer-events-auto scale-100 opacity-100"
            : "pointer-events-none scale-90 opacity-0",
        )}
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
        className={cn(fab, "pointer-events-auto bg-whatsapp hover:bg-whatsapp-dark")}
      >
        <WhatsAppIcon className="h-6 w-6 md:h-7 md:w-7" />
      </a>
      {contact.primaryDisplay && (
        <a
          href={contact.primaryTel}
          aria-label={`Call ${contact.primaryDisplay}`}
          title="Call us"
          className={cn(fab, "pointer-events-auto bg-brand-red hover:bg-brand-red-dark md:hidden")}
        >
          <Phone className="h-5 w-5" aria-hidden="true" />
        </a>
      )}
      {contact.email && (
        <a
          href={`mailto:${contact.email}`}
          aria-label={`Email ${contact.email}`}
          title="Email us"
          className={cn(
            fab,
            "pointer-events-auto hidden bg-brand-red hover:bg-brand-red-dark md:flex",
          )}
        >
          <Mail className="h-6 w-6" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
