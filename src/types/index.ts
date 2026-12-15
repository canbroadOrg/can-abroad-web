export interface ImageAsset {
  src: string;
  alt: string;
  publicId?: string | null;
}

export interface DestinationSection {
  id?: number;
  heading: string;
  body: string;
  displayOrder?: number;
}

export interface Destination {
  id?: number;
  slug: string;
  name: string;
  ctaLabel: string;
  image: ImageAsset;
  summary: string;
  facts: { capital: string; language: string; currency: string };
  article: {
    title: string;
    sections: DestinationSection[];
  };
  seoTitle?: string | null;
  seoDescription?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface ServiceHighlight {
  id?: number;
  text: string;
  displayOrder?: number;
}

export interface Service {
  id?: number;
  slug: string;
  title: string;
  /** Short title used in compact UI (timeline cards, menus). */
  shortTitle: string;
  description: string;
  image: ImageAsset;
  highlights?: ServiceHighlight[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface Testimonial {
  id: string;
  dbId?: number;
  name: string;
  quote: string;
  destinationLabel?: string | null;
  universityLabel?: string | null;
  courseName?: string | null;
  photo: ImageAsset;
  /** CSS object-position used to keep the face in frame. */
  photoPosition?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface AcceptedStudent {
  id: number;
  slug: string;
  studentName: string;
  universityName: string;
  courseName: string;
  destinationLabel?: string | null;
  photo: ImageAsset;
  /** CSS object-position used to keep the student's face well framed. */
  photoPosition?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface BlogPost {
  id?: number;
  slug: string;
  title: string;
  excerpt: string;
  content?: string | null;
  image: ImageAsset;
  category: string;
  status?: "draft" | "published" | "archived";
  isFeatured?: boolean;
  publishedAt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  displayOrder?: number;
}

export interface Stat {
  id: string;
  dbId?: number;
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  description?: string | null;
  iconName?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface NavLink {
  label: string;
  href: string;
  description?: string;
  children?: NavLink[];
}

export interface IntakeInfo {
  id?: number;
  destinationId?: number;
  destinationSlug: string;
  destinationName?: string;
  destinationImage?: ImageAsset;
  /** Typical intake seasons, indicative only. */
  seasons: string;
  notes?: string | null;
  disclaimer?: string | null;
  isFeatured?: boolean;
  isActive?: boolean;
  displayOrder?: number;
}

export interface StudyLevel {
  id: number;
  slug: string;
  name: string;
  shortCode: string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface StudyArea {
  id?: number;
  slug: string;
  label: string;
  description: string;
  iconName?: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  imagePublicId?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface PartnerUniversity {
  id?: number;
  slug?: string;
  name: string;
  country: string;
  destinationId?: number;
  destinationSlug?: string;
  city?: string | null;
  websiteUrl?: string | null;
  logo?: ImageAsset;
  description?: string | null;
  isFeatured?: boolean;
  isActive?: boolean;
  displayOrder?: number;
}

export interface CourseItem {
  id: number;
  slug: string;
  title: string;
  destinationId: number;
  destinationSlug: string;
  destinationName: string;
  studyLevelId: number;
  studyLevelSlug: string;
  studyLevelName: string;
  studyAreaId: number;
  studyAreaSlug: string;
  studyAreaLabel: string;
  universityId: number | null;
  universityName: string | null;
  /** Partner university logo (populated by the public listing query only). */
  universityLogo?: { src: string; alt: string } | null;
  duration: string | null;
  intakeMonths: string | null;
  tuitionNote: string | null;
  description: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  imagePublicId?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}

export interface EventItem {
  id?: number;
  slug: string;
  title: string;
  eventType?: string;
  date: string;
  eventDateIso?: string;
  endDateIso?: string | null;
  location: string;
  mode?: string;
  destinationId?: number | null;
  destinationName?: string | null;
  description: string;
  image?: ImageAsset;
  registrationUrl?: string | null;
  isFeatured?: boolean;
  isActive?: boolean;
  displayOrder?: number;
}

export interface OfficeLocation {
  id: number;
  slug: string;
  name: string;
  officeTitle: string;
  badgeLabel: string;
  areaLabel: string;
  addressLines: string[];
  addressLine1: string;
  addressLine2: string | null;
  addressLine3: string | null;
  locality: string;
  region: string;
  postalCode: string;
  countryCode: string;
  phonePrimary: string | null;
  phoneSecondary: string | null;
  email: string | null;
  image: ImageAsset;
  mapsSearchUrl: string;
  mapsEmbedUrl: string | null;
  isPrimary: boolean;
  isActive: boolean;
  displayOrder: number;
}

export interface PageMetadataRecord {
  id: number;
  routePath: string;
  pageKey: string;
  pageLabel: string;
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string | null;
  ogImageAlt: string | null;
  ogImagePublicId?: string | null;
  noIndex: boolean;
}

export interface PageSectionRecord {
  id: number;
  pageKey: string;
  sectionKey: string;
  sectionLabel: string;
  eyebrow: string | null;
  headingBefore: string | null;
  headingHighlight: string | null;
  headingAfter: string | null;
  headingFull: string | null;
  subtitle: string | null;
  body: string | null;
  bodySecondary: string | null;
  ctaPrimaryLabel: string | null;
  ctaPrimaryHref: string | null;
  ctaSecondaryLabel: string | null;
  ctaSecondaryHref: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  imagePublicId?: string | null;
  extraJson: Record<string, unknown> | null;
  isActive: boolean;
  displayOrder: number;
}

export interface SiteSettingsItem {
  id: number;
  settingKey: string;
  settingGroup: string;
  label: string;
  settingValue: string;
  valueType: string;
  description: string | null;
  displayOrder: number;
}

export interface PublicSiteSettings {
  companyName: string;
  legalName: string;
  tagline: string;
  companyDescription: string;
  siteUrl: string;
  foundedLabel: string;
  locale: string;
  primaryPhoneDisplay: string;
  primaryPhoneDigits: string;
  primaryTel: string;
  secondaryPhoneDisplay: string;
  secondaryPhoneDigits: string;
  secondaryTel: string;
  whatsappDigits: string;
  whatsappUrl: string;
  whatsappDefaultMessage: string;
  email: string;
  tourVideoYoutubeId: string;
  tourVideoWatchUrl: string;
  tourVideoTitle: string;
  tourVideoThumbnailUrl: string;
  tourVideoThumbnailPublicId: string;
  intakeDisclaimer: string;
  hotlineHeadlinePrefix: string;
  hotlineHeadlineSuffix: string;
  footerAboutText: string;
  footerCopyrightText: string;
  footerBottomTagline: string;
  logoUrl: string;
  logoWhiteUrl: string;
}

export interface PublicContactBundle {
  primaryDisplay: string;
  primaryTel: string;
  primaryDigits: string;
  secondaryDisplay: string;
  secondaryTel: string;
  secondaryDigits: string;
  whatsappUrl: string;
  whatsappDefaultMessage: string;
  email: string;
  tourWatchUrl: string;
  officeName: string;
  officeLines: string[];
  officeLocality: string;
  officeRegion: string;
  mapsSearchUrl: string;
}

export type EnquiryStatus = "new" | "contacted" | "in_progress" | "closed" | "spam";

export interface EnquiryRecord {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  destinationName: string | null;
  destinationId: number | null;
  studyLevel: string | null;
  message: string | null;
  sourcePage: string;
  status: EnquiryStatus;
  adminNotes: string | null;
  assignedAdminId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryPayload {
  name: string;
  email: string;
  phone: string;
  destination?: string;
  studyLevel?: string;
  message?: string;
  source?: string;
  website?: string;
}

export interface EnquiryResult {
  ok: boolean;
  mode: "live";
  message: string;
  enquiryId?: number;
}

export interface QueryResult<T> {
  data: T;
  dbAvailable: boolean;
}
