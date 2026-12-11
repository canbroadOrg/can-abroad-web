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

interface MediaLogoRow extends RowDataPacket {
  cloudinary_public_id: string;
  secure_url: string;
}

async function fetchPublicSettingsCached(): Promise<PublicSiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.settings);

  const [rows, logoRows] = await Promise.all([
    query<SettingRow[]>(
      `SELECT setting_key, setting_value
       FROM site_settings
       WHERE is_public = 1
       ORDER BY setting_group ASC, display_order ASC`,
    ),
    query<MediaLogoRow[]>(
      `SELECT cloudinary_public_id, secure_url
       FROM media_assets
       WHERE cloudinary_public_id IN ('canbroad/general/canbroad-logo', 'canbroad/general/canbroad-logo-white')`,
    ),
  ]);

  const map = new Map<string, string>();
  for (const row of rows) {
    map.set(row.setting_key, row.setting_value ?? "");
  }

  const logoMap = new Map<string, string>();
  for (const row of logoRows) {
    logoMap.set(row.cloudinary_public_id, row.secure_url);
  }

  const get = (key: string) => map.get(key) ?? "";
  const primaryDigits = get("primary_phone_digits");
  const secondaryDigits = get("secondary_phone_digits");
  const waDigits = get("whatsapp_number_digits") || primaryDigits;

  return {
    companyName: get("company_name"),
    legalName: get("legal_name"),
    tagline: get("tagline"),
    companyDescription: get("company_description"),
    siteUrl: get("site_url").replace(/\/$/, ""),
    foundedLabel: get("founded_label"),
    locale: get("locale"),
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
    tourVideoThumbnailUrl: get("tour_video_thumbnail_url"),
    tourVideoThumbnailPublicId: get("tour_video_thumbnail_public_id"),
    intakeDisclaimer: get("intake_disclaimer"),
    hotlineHeadlinePrefix: get("hotline_headline_prefix"),
    hotlineHeadlineSuffix: get("hotline_headline_suffix"),
    footerAboutText: get("footer_about_text"),
    footerCopyrightText: get("footer_copyright_text"),
    footerBottomTagline: get("footer_bottom_tagline"),
    logoUrl: get("logo_url") || logoMap.get("canbroad/general/canbroad-logo") || "",
    logoWhiteUrl:
      get("logo_white_url") || logoMap.get("canbroad/general/canbroad-logo-white") || "",
  };
}

export async function getPublicSiteSettings(): Promise<QueryResult<PublicSiteSettings | null>> {
  try {
    const data = await fetchPublicSettingsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/settings] Failed to fetch site settings:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: null, dbAvailable: false };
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
