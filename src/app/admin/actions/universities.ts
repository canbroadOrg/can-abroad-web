"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  isValidSlug,
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
  validateImageUrl,
  validateOptionalHttpUrl,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function saveUniversityAction(input: {
  id?: number;
  name: string;
  slug: string;
  destinationId: number;
  city?: string | null;
  websiteUrl?: string | null;
  logoUrl?: string | null;
  logoAlt?: string | null;
  logoPublicId?: string | null;
  description?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminAction();

    const name = input.name.trim();
    const slug = slugify(input.slug || name);
    const destinationId = parsePositiveInt(input.destinationId);
    const city = (input.city ?? "").trim() || null;
    const websiteUrl = (input.websiteUrl ?? "").trim() || null;
    const logoUrl = (input.logoUrl ?? "").trim() || null;
    const logoAlt = (input.logoAlt ?? "").trim() || null;
    const description = (input.description ?? "").trim() || null;
    const isFeatured = input.isFeatured ? 1 : 0;
    const isActive = input.isActive ? 1 : 0;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);

    if (!name) return { ok: false, message: "University name is required." };
    if (!isValidSlug(slug)) return { ok: false, message: "Please provide a valid URL slug." };
    if (!destinationId) return { ok: false, message: "Please select a valid destination." };

    const webErr = validateOptionalHttpUrl(websiteUrl ?? "", "Website URL");
    if (webErr) return { ok: false, message: webErr };

    if (logoUrl) {
      const logoErr = validateImageUrl(logoUrl, false);
      if (logoErr) return { ok: false, message: logoErr };
    }

    const logoPublicId = await resolvePublicIdForImageUrl(logoUrl, input.logoPublicId);

    interface ExistsRow extends RowDataPacket {
      id: number;
    }
    const destExists = await query<ExistsRow[]>(
      "SELECT id FROM destinations WHERE id = ? LIMIT 1",
      [destinationId],
    );
    if (destExists.length === 0) {
      return { ok: false, message: "Selected destination does not exist." };
    }

    const dup = await query<ExistsRow[]>(
      "SELECT id FROM partner_universities WHERE slug = ? LIMIT 1",
      [slug],
    );

    if (input.id) {
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Slug "${slug}" is already used by another university.` };
      }

      interface PrevMediaRow extends RowDataPacket {
        logo_url: string | null;
        logo_public_id: string | null;
      }
      const prevRows = await query<PrevMediaRow[]>(
        "SELECT logo_url, logo_public_id FROM partner_universities WHERE id = ? LIMIT 1",
        [input.id],
      );
      if (prevRows.length === 0) {
        return { ok: false, message: "University record not found." };
      }

      await execute(
        `UPDATE partner_universities
         SET slug = ?, name = ?, destination_id = ?, city = ?, website_url = ?,
             logo_url = ?, logo_alt = ?, logo_public_id = ?, description = ?, is_featured = ?, is_active = ?, display_order = ?
         WHERE id = ?`,
        [
          slug,
          name,
          destinationId,
          city,
          websiteUrl,
          logoUrl,
          logoAlt,
          logoPublicId,
          description,
          isFeatured,
          isActive,
          displayOrder,
          input.id,
        ],
      );

      await cleanupReplacedMediaAsset({
        oldUrl: prevRows[0].logo_url,
        oldPublicId: prevRows[0].logo_public_id,
        newUrl: logoUrl,
        newPublicId: logoPublicId,
        contextLabel: `partner_universities#${input.id}`,
      });
      invalidatePublicCaches(
        [CACHE_TAGS.universities, CACHE_TAGS.courses],
        ["/universities", "/courses"],
      );
      revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
      return { ok: true, message: `University "${name}" updated.`, data: { id: input.id } };
    }

    if (dup.length > 0) {
      return { ok: false, message: `University slug "${slug}" already exists.` };
    }

    const res = await execute(
      `INSERT INTO partner_universities
        (slug, name, destination_id, city, website_url, logo_url, logo_alt, logo_public_id, description, is_featured, is_active, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        name,
        destinationId,
        city,
        websiteUrl,
        logoUrl,
        logoAlt,
        logoPublicId,
        description,
        isFeatured,
        isActive,
        displayOrder,
      ],
    );

    invalidatePublicCaches(
      [CACHE_TAGS.universities, CACHE_TAGS.courses],
      ["/universities", "/courses"],
    );
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    return {
      ok: true,
      message: `University "${name}" added.`,
      data: { id: Number(res.insertId) },
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save university.",
    };
  }
}

export async function toggleUniversityFieldAction(
  id: number,
  field: "is_active" | "is_featured",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const uniId = parsePositiveInt(id);
    if (!uniId) return { ok: false, message: "Invalid university ID." };

    interface Row extends RowDataPacket {
      is_active: number;
      is_featured: number;
    }
    const rows = await query<Row[]>(
      "SELECT is_active, is_featured FROM partner_universities WHERE id = ? LIMIT 1",
      [uniId],
    );
    if (rows.length === 0) return { ok: false, message: "University not found." };

    const col = field === "is_featured" ? "is_featured" : "is_active";
    const nextVal = rows[0][col] ? 0 : 1;
    await execute(`UPDATE partner_universities SET ${col} = ? WHERE id = ?`, [nextVal, uniId]);

    invalidatePublicCaches(
      [CACHE_TAGS.universities, CACHE_TAGS.courses],
      ["/universities", "/courses"],
    );
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    return { ok: true, message: "University updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update university.",
    };
  }
}

export async function deleteUniversityAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const uniId = parsePositiveInt(id);
    if (!uniId) return { ok: false, message: "Invalid university ID." };

    interface PrevMediaRow extends RowDataPacket {
      logo_url: string | null;
      logo_public_id: string | null;
    }
    const prevRows = await query<PrevMediaRow[]>(
      "SELECT logo_url, logo_public_id FROM partner_universities WHERE id = ? LIMIT 1",
      [uniId],
    );

    await execute("DELETE FROM partner_universities WHERE id = ?", [uniId]);

    if (prevRows.length > 0) {
      await cleanupReplacedMediaAsset({
        oldUrl: prevRows[0].logo_url,
        oldPublicId: prevRows[0].logo_public_id,
        contextLabel: `partner_universities#${uniId} (deleted)`,
      });
    }
    invalidatePublicCaches(
      [CACHE_TAGS.universities, CACHE_TAGS.courses],
      ["/universities", "/courses"],
    );
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    return { ok: true, message: "University deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete university.",
    };
  }
}
