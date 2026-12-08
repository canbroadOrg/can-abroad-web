"use client";

import { useSearchParams } from "next/navigation";
import { destinations } from "@/data/destinations";
import { EnquiryForm } from "@/components/forms/EnquiryForm";

/** Reads optional ?destination=... query param safely inside <Suspense>. */
export function ContactEnquiryWrapper() {
  const searchParams = useSearchParams();
  const raw = searchParams.get("destination") ?? "";
  const matched =
    destinations.find((d) => d.name.toLowerCase() === raw.toLowerCase() || d.slug === raw.toLowerCase())
      ?.name ?? "";

  return <EnquiryForm defaultDestination={matched} source="contact-page" />;
}
