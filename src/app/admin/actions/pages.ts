"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query, withTransaction } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import {
  CACHE_TAGS,
  invalidatePublicCaches,
  pageSectionTag,
  routeForPageKey,
} from "@/lib/cache-tags";
import {
  parsePositiveInt,
  validateImageUrl,
  validateOptionalHref,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function savePageSectionAction(input: {
  id: number;
  eyebrow?: string | null;
  headingBefore?: string | null;
  headingHighlight?: string | null;
  headingAfter?: string | null;
  headingFull?: string | null;
  subtitle?: string | null;
  body?: string | null;
  bodySecondary?: string | null;
  ctaPrimaryLabel?: string | null;
  ctaPrimaryHref?: string | null;
  ctaSecondaryLabel?: string | null;
  ctaSecondaryHref?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  imagePublicId?: string | null;
  extraJson?: Record<string, unknown> | null;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const sectionId = parsePositiveInt(input.id);
    if (!sectionId) return { ok: false, message: "Invalid section ID." };

    interface ExistingRow extends RowDataPacket {
      page_key: string;
      section_key: string;
      image_url: string | null;
      image_public_id: string | null;
    }
    const rows = await query<ExistingRow[]>(
      "SELECT page_key, section_key, image_url, image_public_id FROM page_sections WHERE id = ? LIMIT 1",
      [sectionId],
    );
    if (rows.length === 0) return { ok: false, message: "Page section not found." };

    const imageUrl = (input.imageUrl ?? "").trim() || null;
    if (imageUrl) {
      const imgErr = validateImageUrl(imageUrl, false);
      if (imgErr) return { ok: false, message: imgErr };
    }

    const imagePublicId = await resolvePublicIdForImageUrl(imageUrl, input.imagePublicId);

    const cta1Href = (input.ctaPrimaryHref ?? "").trim() || null;
    if (cta1Href) {
      const err = validateOptionalHref(cta1Href, "Primary button link");
      if (err) return { ok: false, message: err };
    }

    const cta2Href = (input.ctaSecondaryHref ?? "").trim() || null;
    if (cta2Href) {
      const err = validateOptionalHref(cta2Href, "Secondary button link");
      if (err) return { ok: false, message: err };
    }

    const extraSerialized =
      input.extraJson && Object.keys(input.extraJson).length > 0
        ? JSON.stringify(input.extraJson)
        : null;

    await execute(
      `UPDATE page_sections
       SET eyebrow = ?, heading_before = ?, heading_highlight = ?, heading_after = ?,
           heading_full = ?, subtitle = ?, body = ?, body_secondary = ?,
           cta_primary_label = ?, cta_primary_href = ?,
           cta_secondary_label = ?, cta_secondary_href = ?,
           image_url = ?, image_alt = ?, image_public_id = ?, extra_json = ?, is_active = ?
       WHERE id = ?`,
      [
        (input.eyebrow ?? "").trim() || null,
        (input.headingBefore ?? "").trim() || null,
        (input.headingHighlight ?? "").trim() || null,
        (input.headingAfter ?? "").trim() || null,
        (input.headingFull ?? "").trim() || null,
        (input.subtitle ?? "").trim() || null,
        (input.body ?? "").trim() || null,
        (input.bodySecondary ?? "").trim() || null,
        (input.ctaPrimaryLabel ?? "").trim() || null,
        cta1Href,
        (input.ctaSecondaryLabel ?? "").trim() || null,
        cta2Href,
        imageUrl,
        (input.imageAlt ?? "").trim() || null,
        imagePublicId,
        extraSerialized,
        input.isActive ? 1 : 0,
        sectionId,
      ],
    );

    await cleanupReplacedMediaAsset({
      oldUrl: rows[0].image_url,
      oldPublicId: rows[0].image_public_id,
      newUrl: imageUrl,
      newPublicId: imagePublicId,
      contextLabel: `page_sections#${sectionId}`,
    });

    const pageKey = rows[0].page_key;
    invalidatePublicCaches(
      [CACHE_TAGS.pages, pageSectionTag(pageKey)],
      [routeForPageKey(pageKey)],
    );
    revalidatePath("/admin/pages");
    return { ok: true, message: "Page section saved and published." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save page section.",
    };
  }
}

export async function togglePageSectionActiveAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const sectionId = parsePositiveInt(id);
    if (!sectionId) return { ok: false, message: "Invalid section ID." };

    interface Row extends RowDataPacket {
      page_key: string;
      is_active: number;
    }
    const rows = await query<Row[]>(
      "SELECT page_key, is_active FROM page_sections WHERE id = ? LIMIT 1",
      [sectionId],
    );
    if (rows.length === 0) return { ok: false, message: "Section not found." };

    const nextActive = rows[0].is_active ? 0 : 1;
    await execute("UPDATE page_sections SET is_active = ? WHERE id = ?", [nextActive, sectionId]);

    const pageKey = rows[0].page_key;
    invalidatePublicCaches(
      [CACHE_TAGS.pages, pageSectionTag(pageKey)],
      [routeForPageKey(pageKey)],
    );
    revalidatePath("/admin/pages");
    return { ok: true, message: nextActive ? "Section enabled." : "Section hidden." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to toggle section.",
    };
  }
}

export async function movePageSectionOrderAction(
  pageKey: string,
  sectionId: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const secId = parsePositiveInt(sectionId);
    if (!secId) return { ok: false, message: "Invalid section ID." };

    await withTransaction(async (conn) => {
      interface Row extends RowDataPacket {
        id: number;
      }
      const [rows] = await conn.execute<Row[]>(
        "SELECT id FROM page_sections WHERE page_key = ? ORDER BY display_order ASC, id ASC",
        [pageKey],
      );
      const idx = rows.findIndex((r) => Number(r.id) === secId);
      if (idx === -1) return;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= rows.length) return;

      const list = [...rows];
      const [moved] = list.splice(idx, 1);
      list.splice(swapIdx, 0, moved);

      for (let i = 0; i < list.length; i += 1) {
        await conn.execute("UPDATE page_sections SET display_order = ? WHERE id = ?", [
          i + 1,
          list[i].id,
        ]);
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.pages, pageSectionTag(pageKey)],
      [routeForPageKey(pageKey)],
    );
    revalidatePath("/admin/pages");
    return { ok: true, message: "Section order updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder sections.",
    };
  }
}
