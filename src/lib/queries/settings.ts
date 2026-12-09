import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { buildTelLink } from "@/lib/contact";
import type { PublicSiteSettings, QueryResult, SiteSettingsItem } from "@/types";

interface SettingRow extends RowDataPacket {
  id: number;
  setting_key: string;
  setting_group: string;
  label: string;
  setting_value: string;
  value_type: string;
  description: string | null;
  display_order: number;
}

const EMPTY_SETTINGS: PublicSiteSettings = {
  companyName: "CANBROAD",
  legalName: "Canbroad Consultancy",
  tagline: "",
  companyDescription: "",
  siteUrl: "https://www.canbroadinfo.com",
  foundedLabel: "",
  locale: "en_IN",
  primaryPhoneDisplay: "",
  primaryPhoneDigits: "",
  primaryTel: "#",
  secondaryPhoneDisplay: "",
  secondaryPhoneDigits: "",
  secondaryTel: "#",
  whatsappDigits: "",
  whatsappUrl: "#",
  whatsappDefaultMessage: "",
  email: "",
  tourVideoYoutubeId: "",
  tourVideoWatchUrl: "#",
  tourVideoTitle: "",
  intakeDisclaimer: "",
  hotlineHeadlinePrefix: "",
  hotlineHeadlineSuffix: "",
  footerAboutText: "",
  footerCopyrightText: "",
  footerBottomTagline: "",
};

async function fetchPublicSettingsCached(): Promise<PublicSiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.settings);

  const rows = await query<SettingRow[]>(
    `SELECT setting_key, setting_value
     FROM site_settings
     WHERE is_public = 1
     ORDER BY setting_group ASC, display_order ASC`,
  );

  const map = new Map<string, string>();
  for (const row of rows) {
    map.set(row.setting_key, row.setting_value ?? "");
  }

  const get = (key: string) => map.get(key) ?? "";
  const primaryDigits = get("primary_phone_digits");
  const secondaryDigits = get("secondary_phone_digits");
  const waDigits = get("whatsapp_number_digits") || primaryDigits;

  return {
    companyName: get("company_name") || "CANBROAD",
    legalName: get("legal_name") || "Canbroad Consultancy",
    tagline: get("tagline"),
    companyDescription: get("company_description"),
    siteUrl: (get("site_url") || "https://www.canbroadinfo.com").replace(/\/$/, ""),
    foundedLabel: get("founded_label"),
    locale: get("locale") || "en_IN",
    primaryPhoneDisplay: get("primary_phone_display"),
    primaryPhoneDigits: primaryDigits,
    primaryTel: primaryDigits ? buildTelLink(primaryDigits) : "#",
    secondaryPhoneDisplay: get("secondary_phone_display"),
    secondaryPhoneDigits: secondaryDigits,
    secondaryTel: secondaryDigits ? buildTelLink(secondaryDigits) : "#",
    whatsappDigits: waDigits,
    whatsappUrl: waDigits ? `https://wa.me/${waDigits.replace(/[^\d]/g, "")}` : "#",
    whatsappDefaultMessage: get("whatsapp_default_message"),
    email: get("contact_email"),
    tourVideoYoutubeId: get("tour_video_youtube_id"),
    tourVideoWatchUrl: get("tour_video_watch_url"),
    tourVideoTitle: get("tour_video_title"),
    intakeDisclaimer: get("intake_disclaimer"),
    hotlineHeadlinePrefix: get("hotline_headline_prefix"),
    hotlineHeadlineSuffix: get("hotline_headline_suffix"),
    footerAboutText: get("footer_about_text"),
    footerCopyrightText: get("footer_copyright_text"),
    footerBottomTagline: get("footer_bottom_tagline"),
  };
}

export async function getPublicSiteSettings(): Promise<QueryResult<PublicSiteSettings>> {
  try {
    const data = await fetchPublicSettingsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/settings] Failed to fetch site settings:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: EMPTY_SETTINGS, dbAvailable: false };
  }
}

export async function getAllSettingsForAdmin(): Promise<SiteSettingsItem[]> {
  const rows = await query<SettingRow[]>(
    `SELECT id, setting_key, setting_group, label, setting_value, value_type, description, display_order
     FROM site_settings
     ORDER BY FIELD(setting_group, 'identity', 'contact', 'whatsapp', 'video', 'intake', 'footer', 'general'), display_order ASC`,
  );

  return rows.map((r) => ({
    id: Number(r.id),
    settingKey: r.setting_key,
    settingGroup: r.setting_group,
    label: r.label,
    settingValue: r.setting_value,
    valueType: r.value_type,
    description: r.description,
    displayOrder: Number(r.display_order),
  }));
}
