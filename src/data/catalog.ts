import type { EventItem, PartnerUniversity, StudyArea } from "@/types";

/**
 * Study areas mentioned on the existing CANBROAD website's destination guides
 * ("business, engineering, humanities, sciences, arts") plus UG / PG levels.
 */
export const studyLevels = ["Undergraduate (UG)", "Postgraduate (PG)"] as const;

export const studyAreas: StudyArea[] = [
  {
    slug: "business",
    label: "Business",
    description: "Management, commerce and related programmes.",
  },
  {
    slug: "engineering",
    label: "Engineering",
    description: "Engineering and technology programmes.",
  },
  {
    slug: "humanities",
    label: "Humanities",
    description: "Literature, languages, society and culture.",
  },
  {
    slug: "sciences",
    label: "Sciences",
    description: "Natural, life and applied science programmes.",
  },
  {
    slug: "arts",
    label: "Arts",
    description: "Creative and performing arts programmes.",
  },
];

/**
 * Named partner universities.
 * The existing website only publishes the figure "500 Partner Universities" and no list,
 * so this is intentionally empty. Populate it (name, country, optional logo) when CANBROAD
 * supplies a verified list - the UI renders it automatically.
 */
export const partnerUniversities: PartnerUniversity[] = [];

/**
 * Events. No verified events are published on the existing website, so this is empty and the
 * Events page shows an honest "no events scheduled" state with counselling CTAs.
 */
export const events: EventItem[] = [];
