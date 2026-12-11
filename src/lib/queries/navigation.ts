import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveServices } from "@/lib/queries/services";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { getPrimaryOffice } from "@/lib/queries/offices";
import type { NavLink, PublicContactBundle, PublicSiteSettings } from "@/types";

export type PublicShellData =
  | {
      dbAvailable: true;
      mainNav: NavLink[];
      headerCtas: {
        secondary: { label: string; href: string };
        primary: { label: string; href: string };
      };
      footerLinks: {
        explore: { label: string; href: string }[];
        destinations: { label: string; href: string }[];
        services: { label: string; href: string }[];
      };
      settings: PublicSiteSettings;
      contact: PublicContactBundle;
    }
  | {
      dbAvailable: false;
      mainNav: [];
      headerCtas: null;
      footerLinks: null;
      settings: null;
      contact: null;
    };

const EXPLORE_LINKS = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Find Your Course", href: "/courses" },
  { label: "University Partners", href: "/universities" },
  { label: "Success Stories", href: "/success-stories" },
  { label: "Upcoming Intakes", href: "/intakes" },
  { label: "Events", href: "/events" },
  { label: "Blog & News", href: "/blog" },
  { label: "Contact Us", href: "/contact" },
];

async function buildNavigationPayloadCached(): Promise<Extract<PublicShellData, { dbAvailable: true }>> {
  "use cache";
  cacheLife("max");
  cacheTag(
    CACHE_TAGS.navigation,
    CACHE_TAGS.destinations,
    CACHE_TAGS.services,
    CACHE_TAGS.settings,
    CACHE_TAGS.offices,
  );

  const [destRes, svcRes, settingsRes, officeRes] = await Promise.all([
    getActiveDestinations(),
    getActiveServices(),
    getPublicSiteSettings(),
    getPrimaryOffice(),
  ]);

  const dbAvailable =
    destRes.dbAvailable &&
    svcRes.dbAvailable &&
    settingsRes.dbAvailable &&
    settingsRes.data !== null &&
    officeRes.dbAvailable;

  if (!dbAvailable || !settingsRes.data) {
    throw new Error("Database temporarily unavailable while building public shell navigation.");
  }

  const destinations = destRes.data;
  const services = svcRes.data;
  const settings = settingsRes.data;
  const office = officeRes.data;

  const mainNav: NavLink[] = [
    {
      label: "Study Destinations",
      href: "/destinations",
      children: destinations.map((d) => ({
        label: d.name,
        href: `/destinations/${d.slug}`,
      })),
    },
    { label: "Find Your Course", href: "/courses" },
    {
      label: "Our Services",
      href: "/services",
      children: services.map((s) => ({
        label: s.title,
        href: `/services/${s.slug}`,
      })),
    },
    { label: "About Us", href: "/about" },
    {
      label: "More",
      href: "/universities",
      children: [
        { label: "University Partners", href: "/universities" },
        { label: "Success Stories", href: "/success-stories" },
        { label: "Upcoming Intakes", href: "/intakes" },
        { label: "Events", href: "/events" },
        { label: "Blog & News", href: "/blog" },
      ],
    },
  ];

  const contact: PublicContactBundle = {
    primaryDisplay: settings.primaryPhoneDisplay,
    primaryTel: settings.primaryTel,
    primaryDigits: settings.primaryPhoneDigits,
    secondaryDisplay: settings.secondaryPhoneDisplay,
    secondaryTel: settings.secondaryTel,
    secondaryDigits: settings.secondaryPhoneDigits,
    whatsappUrl: settings.whatsappUrl,
    whatsappDefaultMessage: settings.whatsappDefaultMessage,
    email: settings.email,
    tourWatchUrl: settings.tourVideoWatchUrl,
    officeName: office?.name ?? settings.legalName,
    officeLines: office?.addressLines ?? [],
    officeLocality: office?.locality ?? "",
    officeRegion: office?.region ?? "",
    mapsSearchUrl: office?.mapsSearchUrl ?? "/contact",
  };

  return {
    dbAvailable: true,
    mainNav,
    headerCtas: {
      secondary: { label: "Contact Us", href: "/contact" },
      primary: { label: "Free Counselling", href: "/contact#enquiry" },
    },
    footerLinks: {
      explore: EXPLORE_LINKS,
      destinations: destinations.map((d) => ({
        label: d.name,
        href: `/destinations/${d.slug}`,
      })),
      services: services.map((s) => ({
        label: s.title,
        href: `/services/${s.slug}`,
      })),
    },
    settings,
    contact,
  };
}

export async function getPublicShellData(): Promise<PublicShellData> {
  try {
    return await buildNavigationPayloadCached();
  } catch (err) {
    console.error(
      "[queries/navigation] Failed to fetch public shell data:",
      err instanceof Error ? err.message : String(err),
    );
    return {
      dbAvailable: false,
      mainNav: [],
      headerCtas: null,
      footerLinks: null,
      settings: null,
      contact: null,
    };
  }
}
