export interface ImageAsset {
  src: string;
  alt: string;
}

export interface Destination {
  slug: string;
  name: string;
  ctaLabel: string;
  image: ImageAsset;
  summary: string;
  facts: { capital: string; language: string; currency: string };
  article: {
    title: string;
    sections: { heading: string; body: string }[];
  };
}

export interface Service {
  slug: string;
  title: string;
  /** Short title used in compact UI (timeline cards, menus). */
  shortTitle: string;
  description: string;
  image: ImageAsset;
}

export interface Testimonial {
  id: string;
  name: string;
  quote: string;
  photo: ImageAsset;
  /** CSS object-position used to keep the face in frame. */
  photoPosition?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  image: ImageAsset;
  category: string;
}

export interface Stat {
  id: string;
  value: number;
  label: string;
  description?: string;
}

export interface NavLink {
  label: string;
  href: string;
  description?: string;
  children?: NavLink[];
}

export interface IntakeInfo {
  destinationSlug: string;
  /** Typical intake seasons, indicative only. */
  seasons: string;
}

export interface StudyArea {
  slug: string;
  label: string;
  description: string;
}

export interface PartnerUniversity {
  name: string;
  country: string;
  logo?: ImageAsset;
}

export interface EventItem {
  slug: string;
  title: string;
  date: string;
  location: string;
  description: string;
  image?: ImageAsset;
}

export interface EnquiryPayload {
  name: string;
  email: string;
  phone: string;
  destination?: string;
  studyLevel?: string;
  message?: string;
  source?: string;
}

export interface EnquiryResult {
  ok: boolean;
  /** `demo` = frontend-only, nothing was transmitted or stored. */
  mode: "demo" | "live";
  message: string;
}
