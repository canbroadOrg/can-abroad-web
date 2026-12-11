"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query, withTransaction } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
  validateImageUrl,
  validateOptionalHttpUrl,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function saveSiteSettingsBatchAction(
  updates: { settingKey: string; settingValue: string }[],
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!Array.isArray(updates) || updates.length === 0) {
      return { ok: false, message: "No settings provided to update." };
    }

    for (const item of updates) {
      const key = item.settingKey;
      const val = (item.settingValue ?? "").trim();

      if (key === "company_name" && !val) {
        return { ok: false, message: "Company name cannot be empty." };
      }
      if (key === "contact_email" && (!val || !EMAIL_RE.test(val))) {
        return { ok: false, message: "Please provide a valid contact email address." };
      }
      if (
        (key === "site_url" || key === "tour_video_watch_url") &&
        val
      ) {
        const err = validateOptionalHttpUrl(val, key);
        if (err) return { ok: false, message: err };
      }
      if (
        (key === "primary_phone_digits" ||
          key === "secondary_phone_digits" ||
          key === "whatsapp_number_digits") &&
        val &&
        !/^\d{8,15}$/.test(val)
      ) {
        return {
          ok: false,
          message: `Phone digits for "${key}" must contain 8 to 15 digits only (e.g. 919876543210).`,
        };
      }
    }

    await withTransaction(async (conn) => {
      for (const item of updates) {
        await conn.execute(
          "UPDATE site_settings SET setting_value = ? WHERE setting_key = ?",
          [item.settingValue.trim(), item.settingKey],
        );
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.settings, CACHE_TAGS.navigation, CACHE_TAGS.intakes],
      ["/", "/about", "/contact", "/intakes", "/services", "/destinations", "/courses", "/universities", "/success-stories", "/events", "/blog", "/sitemap.xml", "/robots.txt"],
    );
    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");
    return { ok: true, message: "Site settings saved and published." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save site settings.",
    };
  }
}

export async function saveOfficeLocationAction(input: {
  id?: number;
  name: string;
  officeTitle: string;
  badgeLabel: string;
  areaLabel: string;
  addressLine1: string;
  addressLine2?: string | null;
  addressLine3?: string | null;
  locality: string;
  region: string;
  postalCode: string;
  countryCode: string;
  phonePrimary?: string | null;
  phoneSecondary?: string | null;
  email?: string | null;
  imageUrl: string;
  imageAlt: string;
  imagePublicId?: string | null;
  mapsSearchUrl: string;
  mapsEmbedUrl?: string | null;
  isPrimary: boolean;
  isActive: boolean;
  displayOrder: number;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();

    const name = input.name.trim();
    const officeTitle = input.officeTitle.trim();
    const badgeLabel = input.badgeLabel.trim();
    const areaLabel = input.areaLabel.trim();
    const line1 = input.addressLine1.trim();
    const line2 = (input.addressLine2 ?? "").trim() || null;
    const line3 = (input.addressLine3 ?? "").trim() || null;
    const locality = input.locality.trim();
    const region = input.region.trim();
    const postalCode = input.postalCode.trim();
    const countryCode = input.countryCode.trim() || "IN";
    const phonePrimary = (input.phonePrimary ?? "").trim() || null;
    const phoneSecondary = (input.phoneSecondary ?? "").trim() || null;
    const email = (input.email ?? "").trim() || null;
    const imageUrl = input.imageUrl.trim();
    const imageAlt = input.imageAlt.trim();
    const mapsSearchUrl = input.mapsSearchUrl.trim();
    const mapsEmbedUrl = (input.mapsEmbedUrl ?? "").trim() || null;
    const isPrimary = input.isPrimary ? 1 : 0;
    const isActive = input.isActive ? 1 : 0;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);

    if (!name || !officeTitle || !line1 || !locality || !region || !postalCode) {
      return { ok: false, message: "Required office identity and address fields are missing." };
    }
    const imgErr = validateImageUrl(imageUrl, true);
    if (imgErr) return { ok: false, message: imgErr };

    const imagePublicId = await resolvePublicIdForImageUrl(imageUrl, input.imagePublicId);
    const mapErr = validateOptionalHttpUrl(mapsSearchUrl, "Google Maps URL");
    if (mapErr || !mapsSearchUrl) {
      return { ok: false, message: mapErr || "Google Maps URL is required." };
    }
    if (mapsEmbedUrl) {
      const embErr = validateOptionalHttpUrl(mapsEmbedUrl, "Maps Embed URL");
      if (embErr) return { ok: false, message: embErr };
    }

    if (input.id) {
      interface PrevMediaRow extends RowDataPacket {
        image_url: string | null;
        image_public_id: string | null;
      }
      const prevRows = await query<PrevMediaRow[]>(
        "SELECT image_url, image_public_id FROM office_locations WHERE id = ? LIMIT 1",
        [input.id],
      );

      await execute(
        `UPDATE office_locations
         SET name = ?, office_title = ?, badge_label = ?, area_label = ?,
             address_line_1 = ?, address_line_2 = ?, address_line_3 = ?,
             locality = ?, region = ?, postal_code = ?, country_code = ?,
             phone_primary = ?, phone_secondary = ?, email = ?,
             image_url = ?, image_alt = ?, image_public_id = ?, maps_search_url = ?, maps_embed_url = ?,
             is_primary = ?, is_active = ?, display_order = ?
         WHERE id = ?`,
        [
          name,
          officeTitle,
          badgeLabel,
          areaLabel,
          line1,
          line2,
          line3,
          locality,
          region,
          postalCode,
          countryCode,
          phonePrimary,
          phoneSecondary,
          email,
          imageUrl,
          imageAlt,
          imagePublicId,
          mapsSearchUrl,
          mapsEmbedUrl,
          isPrimary,
          isActive,
          displayOrder,
          input.id,
        ],
      );

      if (prevRows.length > 0) {
        await cleanupReplacedMediaAsset({
          oldUrl: prevRows[0].image_url,
          oldPublicId: prevRows[0].image_public_id,
          newUrl: imageUrl,
          newPublicId: imagePublicId,
          contextLabel: `office_locations#${input.id}`,
        });
      }
    } else {
      const slug = slugify(`${officeTitle}-${locality}`) || `office-${Date.now()}`;
      await execute(
        `INSERT INTO office_locations
          (slug, name, office_title, badge_label, area_label, address_line_1, address_line_2, address_line_3,
           locality, region, postal_code, country_code, phone_primary, phone_secondary, email,
           image_url, image_alt, image_public_id, maps_search_url, maps_embed_url, is_primary, is_active, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          slug,
          name,
          officeTitle,
          badgeLabel,
          areaLabel,
          line1,
          line2,
          line3,
          locality,
          region,
          postalCode,
          countryCode,
          phonePrimary,
          phoneSecondary,
          email,
          imageUrl,
          imageAlt,
          imagePublicId,
          mapsSearchUrl,
          mapsEmbedUrl,
          isPrimary,
          isActive,
          displayOrder,
        ],
      );
    }

    invalidatePublicCaches(
      [CACHE_TAGS.offices, CACHE_TAGS.navigation],
      ["/", "/contact", "/events"],
    );
    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");
    return { ok: true, message: "Office location saved." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save office location.",
    };
  }
}

export async function saveStatAction(input: {
  id: number;
  value: number;
  suffix: string;
  label: string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const statId = parsePositiveInt(input.id);
    if (!statId) return { ok: false, message: "Invalid statistic ID." };

    const value = parseNonNegativeInt(input.value, 0);
    const suffix = input.suffix.trim().slice(0, 16);
    const label = input.label.trim();
    const description = (input.description ?? "").trim() || null;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    if (!label) return { ok: false, message: "Statistic label is required." };

    await execute(
      `UPDATE stats
       SET value = ?, suffix = ?, label = ?, description = ?, display_order = ?, is_active = ?
       WHERE id = ?`,
      [value, suffix, label, description, displayOrder, isActive, statId],
    );

    invalidatePublicCaches(
      [CACHE_TAGS.stats],
      ["/", "/about", "/services", "/universities", "/success-stories"],
    );
    revalidatePath("/admin/settings");
    return { ok: true, message: `Statistic "${label}" updated.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update statistic.",
    };
  }
}
