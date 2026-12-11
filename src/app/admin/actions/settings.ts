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

    interface PrevSettingRow extends RowDataPacket {
      setting_key: string;
      setting_value: string;
    }

    let prevThumbUrl: string | null = null;
    let prevThumbPublicId: string | null = null;
    const nextThumbUpdate = updates.find((u) => u.settingKey === "tour_video_thumbnail_url");
    const nextThumbPidUpdate = updates.find((u) => u.settingKey === "tour_video_thumbnail_public_id");

    if (nextThumbUpdate) {
      const thumbErr = validateImageUrl(nextThumbUpdate.settingValue.trim(), false);
      if (thumbErr) return { ok: false, message: thumbErr };

      const prevRows = await query<PrevSettingRow[]>(
        `SELECT setting_key, setting_value
         FROM site_settings
         WHERE setting_key IN ('tour_video_thumbnail_url', 'tour_video_thumbnail_public_id')`,
      );
      for (const r of prevRows) {
        if (r.setting_key === "tour_video_thumbnail_url") prevThumbUrl = r.setting_value || null;
        if (r.setting_key === "tour_video_thumbnail_public_id") prevThumbPublicId = r.setting_value || null;
      }
    }

    const UPSERTABLE_VIDEO_KEYS: Record<string, { label: string; valueType: string; description: string; order: number }> = {
      tour_video_thumbnail_url: {
        label: "Tour Video Thumbnail URL",
        valueType: "image",
        description: "Optional custom thumbnail image URL displayed before the tour video plays.",
        order: 4,
      },
      tour_video_thumbnail_public_id: {
        label: "Tour Video Thumbnail Public ID",
        valueType: "text",
        description: "Cloudinary public ID for the optional custom tour video thumbnail.",
        order: 5,
      },
    };

    const resolvedThumbPublicId =
      nextThumbUpdate && nextThumbUpdate.settingValue.trim()
        ? await resolvePublicIdForImageUrl(
            nextThumbUpdate.settingValue.trim(),
            nextThumbPidUpdate?.settingValue.trim() || null,
          )
        : null;

    await withTransaction(async (conn) => {
      for (const item of updates) {
        const trimmedVal =
          item.settingKey === "tour_video_thumbnail_public_id" && nextThumbUpdate
            ? resolvedThumbPublicId ?? ""
            : item.settingValue.trim();

        const [result] = await conn.execute<import("mysql2/promise").ResultSetHeader>(
          "UPDATE site_settings SET setting_value = ? WHERE setting_key = ?",
          [trimmedVal, item.settingKey],
        );

        if (result.affectedRows === 0 && UPSERTABLE_VIDEO_KEYS[item.settingKey]) {
          const meta = UPSERTABLE_VIDEO_KEYS[item.settingKey];
          await conn.execute(
            `INSERT INTO site_settings (setting_key, setting_group, label, setting_value, value_type, description, is_public, display_order)
             VALUES (?, 'video', ?, ?, ?, ?, 1, ?)`,
            [item.settingKey, meta.label, trimmedVal, meta.valueType, meta.description, meta.order],
          );
        }
      }
    });

    if (nextThumbUpdate) {
      const nextThumbUrl = nextThumbUpdate.settingValue.trim() || null;
      await cleanupReplacedMediaAsset({
        oldUrl: prevThumbUrl,
        oldPublicId: prevThumbPublicId,
        newUrl: nextThumbUrl,
        newPublicId: resolvedThumbPublicId,
        contextLabel: "site_settings:tour_video_thumbnail",
      });
    }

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

const STATS_REVALIDATE_PATHS = ["/", "/about", "/services", "/universities", "/success-stories"];

function isMissingPrefixColError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("Unknown column") && msg.includes("prefix");
}

export async function saveStatAction(input: {
  id: number;
  value: number;
  prefix?: string;
  suffix: string;
  label: string;
  description?: string | null;
  iconName?: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const statId = parsePositiveInt(input.id);
    if (!statId) return { ok: false, message: "Invalid statistic ID." };

    const value = parseNonNegativeInt(input.value, 0);
    const prefix = (input.prefix ?? "").trim().slice(0, 16);
    const suffix = input.suffix.trim().slice(0, 16);
    const label = input.label.trim();
    const description = (input.description ?? "").trim() || null;
    const iconName = (input.iconName ?? "Globe").trim().slice(0, 64) || "Globe";
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    if (!label) return { ok: false, message: "Statistic label is required." };

    try {
      await execute(
        `UPDATE stats
         SET value = ?, prefix = ?, suffix = ?, label = ?, description = ?, icon_name = ?, display_order = ?, is_active = ?
         WHERE id = ?`,
        [value, prefix, suffix, label, description, iconName, displayOrder, isActive, statId],
      );
    } catch (err) {
      if (!isMissingPrefixColError(err)) throw err;
      await execute(
        `UPDATE stats
         SET value = ?, suffix = ?, label = ?, description = ?, icon_name = ?, display_order = ?, is_active = ?
         WHERE id = ?`,
        [value, suffix, label, description, iconName, displayOrder, isActive, statId],
      );
    }

    invalidatePublicCaches([CACHE_TAGS.stats], STATS_REVALIDATE_PATHS);
    revalidatePath("/admin/settings");
    return { ok: true, message: `Statistic "${label}" updated.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update statistic.",
    };
  }
}

export async function createStatAction(input: {
  statKey?: string;
  value: number;
  prefix?: string;
  suffix: string;
  label: string;
  description?: string | null;
  iconName?: string;
  displayOrder?: number;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const label = input.label.trim();
    if (!label) return { ok: false, message: "Statistic label is required." };

    const baseKey = slugify(input.statKey?.trim() || label).replace(/-/g, "_");
    const statKey = (baseKey || `metric_${Date.now()}`).slice(0, 64);

    const existing = await query<RowDataPacket[]>(
      "SELECT id FROM stats WHERE stat_key = ? LIMIT 1",
      [statKey],
    );
    const finalKey =
      existing.length > 0 ? `${statKey.slice(0, 50)}_${Date.now().toString().slice(-6)}` : statKey;

    const value = parseNonNegativeInt(input.value, 0);
    const prefix = (input.prefix ?? "").trim().slice(0, 16);
    const suffix = input.suffix.trim().slice(0, 16);
    const description = (input.description ?? "").trim() || null;
    const iconName = (input.iconName ?? "Globe").trim().slice(0, 64) || "Globe";
    const isActive = input.isActive ? 1 : 0;

    let displayOrder = parseNonNegativeInt(input.displayOrder, 0);
    if (!displayOrder) {
      interface MaxOrderRow extends RowDataPacket {
        max_order: number | null;
      }
      const maxRows = await query<MaxOrderRow[]>("SELECT MAX(display_order) AS max_order FROM stats");
      displayOrder = Number(maxRows[0]?.max_order ?? 0) + 1;
    }

    try {
      await execute(
        `INSERT INTO stats (stat_key, value, prefix, suffix, label, description, icon_name, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [finalKey, value, prefix, suffix, label, description, iconName, displayOrder, isActive],
      );
    } catch (err) {
      if (!isMissingPrefixColError(err)) throw err;
      await execute(
        `INSERT INTO stats (stat_key, value, suffix, label, description, icon_name, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [finalKey, value, suffix, label, description, iconName, displayOrder, isActive],
      );
    }

    invalidatePublicCaches([CACHE_TAGS.stats], STATS_REVALIDATE_PATHS);
    revalidatePath("/admin/settings");
    return { ok: true, message: `Metric "${label}" created.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to create statistic.",
    };
  }
}

export async function deleteStatAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const statId = parsePositiveInt(id);
    if (!statId) return { ok: false, message: "Invalid statistic ID." };

    await execute("DELETE FROM stats WHERE id = ?", [statId]);

    invalidatePublicCaches([CACHE_TAGS.stats], STATS_REVALIDATE_PATHS);
    revalidatePath("/admin/settings");
    return { ok: true, message: "Metric deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete statistic.",
    };
  }
}

export async function reorderStatsAction(orderedIds: number[]): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return { ok: false, message: "No metrics provided to reorder." };
    }

    await withTransaction(async (conn) => {
      for (let idx = 0; idx < orderedIds.length; idx += 1) {
        const statId = parsePositiveInt(orderedIds[idx]);
        if (!statId) continue;
        await conn.execute("UPDATE stats SET display_order = ? WHERE id = ?", [idx + 1, statId]);
      }
    });

    invalidatePublicCaches([CACHE_TAGS.stats], STATS_REVALIDATE_PATHS);
    revalidatePath("/admin/settings");
    return { ok: true, message: "Metric order updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder metrics.",
    };
  }
}
