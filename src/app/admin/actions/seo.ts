"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { CACHE_TAGS, invalidatePublicCaches, pageMetaTag } from "@/lib/cache-tags";
import { parsePositiveInt, validateImageUrl } from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function savePageMetadataAction(input: {
  id: number;
  seoTitle: string;
  seoDescription: string;
  ogImageUrl?: string | null;
  ogImageAlt?: string | null;
  ogImagePublicId?: string | null;
  noIndex: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const metaId = parsePositiveInt(input.id);
    if (!metaId) return { ok: false, message: "Invalid page metadata ID." };

    const seoTitle = input.seoTitle.trim();
    const seoDescription = input.seoDescription.trim();
    const ogImageUrl = (input.ogImageUrl ?? "").trim() || null;
    const ogImageAlt = (input.ogImageAlt ?? "").trim() || null;
    const noIndex = input.noIndex ? 1 : 0;

    if (!seoTitle || seoTitle.length > 160) {
      return { ok: false, message: "SEO title is required and must be 160 characters or fewer." };
    }
    if (!seoDescription || seoDescription.length > 500) {
      return {
        ok: false,
        message: "SEO description is required and must be 500 characters or fewer.",
      };
    }
    if (ogImageUrl) {
      const imgErr = validateImageUrl(ogImageUrl, false);
      if (imgErr) return { ok: false, message: imgErr };
    }

    const ogImagePublicId = await resolvePublicIdForImageUrl(ogImageUrl, input.ogImagePublicId);

    interface Row extends RowDataPacket {
      route_path: string;
      og_image_url: string | null;
      og_image_public_id: string | null;
    }
    const rows = await query<Row[]>(
      "SELECT route_path, og_image_url, og_image_public_id FROM page_metadata WHERE id = ? LIMIT 1",
      [metaId],
    );
    if (rows.length === 0) return { ok: false, message: "Metadata record not found." };

    await execute(
      `UPDATE page_metadata
       SET seo_title = ?, seo_description = ?, og_image_url = ?, og_image_alt = ?, og_image_public_id = ?, no_index = ?
       WHERE id = ?`,
      [seoTitle, seoDescription, ogImageUrl, ogImageAlt, ogImagePublicId, noIndex, metaId],
    );

    await cleanupReplacedMediaAsset({
      oldUrl: rows[0].og_image_url,
      oldPublicId: rows[0].og_image_public_id,
      newUrl: ogImageUrl,
      newPublicId: ogImagePublicId,
      contextLabel: `page_metadata#${metaId}`,
    });

    const routePath = rows[0].route_path;
    invalidatePublicCaches(
      [CACHE_TAGS.metadata, pageMetaTag(routePath)],
      [routePath, "/sitemap.xml"],
    );
    revalidatePath("/admin/seo");
    return { ok: true, message: `SEO metadata for "${routePath}" saved.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save SEO metadata.",
    };
  }
}
