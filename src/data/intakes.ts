import type { IntakeInfo } from "@/types";

/**
 * INDICATIVE intake seasons per destination (general public knowledge, NOT CANBROAD-published
 * dates). The existing CANBROAD website lists no intake information, so every surface that
 * renders this data carries an "indicative - confirm with a counsellor" notice.
 * Replace with CANBROAD-confirmed dates once supplied.
 */
export const intakes: IntakeInfo[] = [
  { destinationSlug: "united-kingdom", seasons: "September & January" },
  { destinationSlug: "canada", seasons: "September, January & May" },
  { destinationSlug: "france", seasons: "September & January" },
  { destinationSlug: "australia", seasons: "February & July" },
  { destinationSlug: "united-states", seasons: "August / Fall & January / Spring" },
  { destinationSlug: "germany", seasons: "October (Winter) & April (Summer)" },
  { destinationSlug: "switzerland", seasons: "September & February" },
  { destinationSlug: "poland", seasons: "October & February / March" },
];

export const intakeDisclaimer =
  "Intake seasons shown are indicative and vary by university and programme. Please confirm current dates and availability with a CANBROAD counsellor.";
