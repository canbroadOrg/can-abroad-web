"use client";

import { useSearchParams } from "next/navigation";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import type { PublicContactBundle } from "@/types";

interface ContactEnquiryWrapperProps {
  destinationsList: { slug: string; name: string }[];
  studyLevelsList: string[];
  contact: PublicContactBundle;
}

/** Reads optional ?destination=... query param safely inside <Suspense>. */
export function ContactEnquiryWrapper({
  destinationsList,
  studyLevelsList,
  contact,
}: ContactEnquiryWrapperProps) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("destination") ?? "";
  const matched =
    destinationsList.find(
      (d) => d.name.toLowerCase() === raw.toLowerCase() || d.slug === raw.toLowerCase(),
    )?.name ?? "";

  return (
    <EnquiryForm
      defaultDestination={matched}
      source="contact-page"
      destinationsList={destinationsList}
      studyLevelsList={studyLevelsList}
      contact={contact}
    />
  );
}
