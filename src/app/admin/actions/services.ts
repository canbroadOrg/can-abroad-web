"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query, withTransaction } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { CACHE_TAGS, invalidatePublicCaches, serviceTag } from "@/lib/cache-tags";
import {
  isValidSlug,
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
  validateImageUrl,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function saveServiceAction(input: {
  id?: number;
  title: string;
  shortTitle: string;
  slug: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  imagePublicId?: string | null;
  seoTitle?: string;
  seoDescription?: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminAction();

    const title = input.title.trim();
    const shortTitle = input.shortTitle.trim() || title;
    const slug = slugify(input.slug || title);
    const description = input.description.trim();
    const imageUrl = input.imageUrl.trim();
    const imageAlt = input.imageAlt.trim();
    const seoTitle = (input.seoTitle ?? "").trim() || null;
    const seoDescription = (input.seoDescription ?? "").trim() || null;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    if (!title) return { ok: false, message: "Service title is required." };
    if (!isValidSlug(slug)) return { ok: false, message: "Please enter a valid URL slug." };
    if (!description) return { ok: false, message: "Service description is required." };
    const imgErr = validateImageUrl(imageUrl, true);
    if (imgErr) return { ok: false, message: imgErr };
    if (!imageAlt) return { ok: false, message: "Image alt text is required." };

    const imagePublicId = await resolvePublicIdForImageUrl(imageUrl, input.imagePublicId);

    interface SvcRow extends RowDataPacket {
      id: number;
      slug: string;
      image_url: string;
      image_public_id: string | null;
    }
    const dup = await query<SvcRow[]>(
      "SELECT id, slug, image_url, image_public_id FROM services WHERE slug = ? LIMIT 1",
      [slug],
    );

    if (input.id) {
      const existing = await query<SvcRow[]>(
        "SELECT id, slug, image_url, image_public_id FROM services WHERE id = ? LIMIT 1",
        [input.id],
      );
      if (existing.length === 0) return { ok: false, message: "Service not found." };
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Another service already uses slug "${slug}".` };
      }

      const oldSlug = existing[0].slug;
      await execute(
        `UPDATE services
         SET slug = ?, title = ?, short_title = ?, description = ?, image_url = ?, image_alt = ?, image_public_id = ?,
             seo_title = ?, seo_description = ?, display_order = ?, is_active = ?
         WHERE id = ?`,
        [
          slug,
          title,
          shortTitle,
          description,
          imageUrl,
          imageAlt,
          imagePublicId,
          seoTitle,
          seoDescription,
          displayOrder,
          isActive,
          input.id,
        ],
      );

      await cleanupReplacedMediaAsset({
        oldUrl: existing[0].image_url,
        oldPublicId: existing[0].image_public_id,
        newUrl: imageUrl,
        newPublicId: imagePublicId,
        contextLabel: `services#${input.id}`,
      });

      invalidatePublicCaches(
        [
          CACHE_TAGS.services,
          CACHE_TAGS.navigation,
          serviceTag(slug),
          ...(oldSlug !== slug ? [serviceTag(oldSlug)] : []),
        ],
        [
          "/",
          "/services",
          "/about",
          "/sitemap.xml",
          `/services/${slug}`,
          ...(oldSlug !== slug ? [`/services/${oldSlug}`] : []),
        ],
      );
      revalidatePath("/admin/services");
      return { ok: true, message: `Service "${title}" updated.`, data: { id: input.id } };
    }

    if (dup.length > 0) {
      return { ok: false, message: `Service slug "${slug}" already exists.` };
    }

    const res = await execute(
      `INSERT INTO services
        (slug, title, short_title, description, image_url, image_alt, image_public_id, seo_title, seo_description, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        title,
        shortTitle,
        description,
        imageUrl,
        imageAlt,
        imagePublicId,
        seoTitle,
        seoDescription,
        displayOrder,
        isActive,
      ],
    );

    invalidatePublicCaches(
      [CACHE_TAGS.services, CACHE_TAGS.navigation, serviceTag(slug)],
      ["/", "/services", "/about", "/sitemap.xml", `/services/${slug}`],
    );
    revalidatePath("/admin/services");
    return {
      ok: true,
      message: `Service "${title}" created.`,
      data: { id: Number(res.insertId) },
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to save service." };
  }
}

export async function toggleServiceActiveAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const svcId = parsePositiveInt(id);
    if (!svcId) return { ok: false, message: "Invalid service ID." };

    interface Row extends RowDataPacket {
      slug: string;
      is_active: number;
    }
    const rows = await query<Row[]>("SELECT slug, is_active FROM services WHERE id = ? LIMIT 1", [
      svcId,
    ]);
    if (rows.length === 0) return { ok: false, message: "Service not found." };

    const nextActive = rows[0].is_active ? 0 : 1;
    await execute("UPDATE services SET is_active = ? WHERE id = ?", [nextActive, svcId]);

    invalidatePublicCaches(
      [CACHE_TAGS.services, CACHE_TAGS.navigation, serviceTag(rows[0].slug)],
      ["/", "/services", "/about", `/services/${rows[0].slug}`],
    );
    revalidatePath("/admin/services");
    return { ok: true, message: nextActive ? "Service activated." : "Service deactivated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update service status.",
    };
  }
}

export async function deleteServiceAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const svcId = parsePositiveInt(id);
    if (!svcId) return { ok: false, message: "Invalid service ID." };

    interface Row extends RowDataPacket {
      slug: string;
      title: string;
      image_url: string;
      image_public_id: string | null;
    }
    const rows = await query<Row[]>(
      "SELECT slug, title, image_url, image_public_id FROM services WHERE id = ? LIMIT 1",
      [svcId],
    );
    if (rows.length === 0) return { ok: false, message: "Service not found." };

    await execute("DELETE FROM services WHERE id = ?", [svcId]);

    await cleanupReplacedMediaAsset({
      oldUrl: rows[0].image_url,
      oldPublicId: rows[0].image_public_id,
      contextLabel: `services#${svcId} (deleted)`,
    });

    invalidatePublicCaches(
      [CACHE_TAGS.services, CACHE_TAGS.navigation, serviceTag(rows[0].slug)],
      ["/", "/services", "/about", "/sitemap.xml", `/services/${rows[0].slug}`],
    );
    revalidatePath("/admin/services");
    return { ok: true, message: `Service "${rows[0].title}" deleted.` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to delete service." };
  }
}

export async function moveServiceOrderAction(
  id: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const svcId = parsePositiveInt(id);
    if (!svcId) return { ok: false, message: "Invalid service ID." };

    interface Row extends RowDataPacket {
      id: number;
    }
    const all = await query<Row[]>("SELECT id FROM services ORDER BY display_order ASC, id ASC");
    const idx = all.findIndex((r) => Number(r.id) === svcId);
    if (idx === -1) return { ok: false, message: "Service not found." };
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= all.length) return { ok: true, message: "Order unchanged." };

    const list = [...all];
    const [moved] = list.splice(idx, 1);
    list.splice(swapIdx, 0, moved);

    await withTransaction(async (conn) => {
      for (let i = 0; i < list.length; i += 1) {
        await conn.execute("UPDATE services SET display_order = ? WHERE id = ?", [i + 1, list[i].id]);
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.services, CACHE_TAGS.navigation],
      ["/", "/services", "/about"],
    );
    revalidatePath("/admin/services");
    return { ok: true, message: "Service order updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder services.",
    };
  }
}

export async function saveServiceHighlightAction(input: {
  serviceId: number;
  highlightId?: number;
  text: string;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const serviceId = parsePositiveInt(input.serviceId);
    if (!serviceId) return { ok: false, message: "Invalid service ID." };

    const text = input.text.trim();
    if (!text) return { ok: false, message: "Highlight text is required." };

    interface SvcRow extends RowDataPacket {
      slug: string;
    }
    const svcRows = await query<SvcRow[]>("SELECT slug FROM services WHERE id = ? LIMIT 1", [
      serviceId,
    ]);
    if (svcRows.length === 0) return { ok: false, message: "Service not found." };

    if (input.highlightId) {
      const hlId = parsePositiveInt(input.highlightId);
      if (!hlId) return { ok: false, message: "Invalid highlight ID." };
      await execute(
        "UPDATE service_highlights SET highlight_text = ? WHERE id = ? AND service_id = ?",
        [text, hlId, serviceId],
      );
    } else {
      interface MaxRow extends RowDataPacket {
        max_order: number | null;
      }
      const maxRows = await query<MaxRow[]>(
        "SELECT MAX(display_order) AS max_order FROM service_highlights WHERE service_id = ?",
        [serviceId],
      );
      const nextOrder = Number(maxRows[0]?.max_order ?? 0) + 1;
      await execute(
        "INSERT INTO service_highlights (service_id, highlight_text, display_order) VALUES (?, ?, ?)",
        [serviceId, text, nextOrder],
      );
    }

    invalidatePublicCaches(
      [CACHE_TAGS.services, serviceTag(svcRows[0].slug)],
      [`/services/${svcRows[0].slug}`],
    );
    revalidatePath("/admin/services");
    return { ok: true, message: input.highlightId ? "Highlight updated." : "Highlight added." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save highlight.",
    };
  }
}

export async function deleteServiceHighlightAction(
  serviceId: number,
  highlightId: number,
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const svcId = parsePositiveInt(serviceId);
    const hlId = parsePositiveInt(highlightId);
    if (!svcId || !hlId) return { ok: false, message: "Invalid highlight parameters." };

    interface SvcRow extends RowDataPacket {
      slug: string;
    }
    const svcRows = await query<SvcRow[]>("SELECT slug FROM services WHERE id = ? LIMIT 1", [svcId]);
    if (svcRows.length === 0) return { ok: false, message: "Service not found." };

    await withTransaction(async (conn) => {
      await conn.execute("DELETE FROM service_highlights WHERE id = ? AND service_id = ?", [
        hlId,
        svcId,
      ]);
      interface HlRow extends RowDataPacket {
        id: number;
      }
      const [remaining] = await conn.execute<HlRow[]>(
        "SELECT id FROM service_highlights WHERE service_id = ? ORDER BY display_order ASC, id ASC",
        [svcId],
      );
      await conn.execute(
        "UPDATE service_highlights SET display_order = display_order + 10000 WHERE service_id = ?",
        [svcId],
      );
      for (let i = 0; i < remaining.length; i += 1) {
        await conn.execute("UPDATE service_highlights SET display_order = ? WHERE id = ?", [
          i + 1,
          remaining[i].id,
        ]);
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.services, serviceTag(svcRows[0].slug)],
      [`/services/${svcRows[0].slug}`],
    );
    revalidatePath("/admin/services");
    return { ok: true, message: "Highlight removed." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete highlight.",
    };
  }
}

export async function moveServiceHighlightAction(
  serviceId: number,
  highlightId: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const svcId = parsePositiveInt(serviceId);
    const hlId = parsePositiveInt(highlightId);
    if (!svcId || !hlId) return { ok: false, message: "Invalid parameters." };

    interface SvcRow extends RowDataPacket {
      slug: string;
    }
    const svcRows = await query<SvcRow[]>("SELECT slug FROM services WHERE id = ? LIMIT 1", [svcId]);
    if (svcRows.length === 0) return { ok: false, message: "Service not found." };

    await withTransaction(async (conn) => {
      interface HlRow extends RowDataPacket {
        id: number;
      }
      const [rows] = await conn.execute<HlRow[]>(
        "SELECT id FROM service_highlights WHERE service_id = ? ORDER BY display_order ASC, id ASC",
        [svcId],
      );
      const idx = rows.findIndex((r) => Number(r.id) === hlId);
      if (idx === -1) return;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= rows.length) return;

      const list = [...rows];
      const [moved] = list.splice(idx, 1);
      list.splice(swapIdx, 0, moved);

      await conn.execute(
        "UPDATE service_highlights SET display_order = display_order + 10000 WHERE service_id = ?",
        [svcId],
      );
      for (let i = 0; i < list.length; i += 1) {
        await conn.execute("UPDATE service_highlights SET display_order = ? WHERE id = ?", [
          i + 1,
          list[i].id,
        ]);
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.services, serviceTag(svcRows[0].slug)],
      [`/services/${svcRows[0].slug}`],
    );
    revalidatePath("/admin/services");
    return { ok: true, message: "Highlights reordered." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder highlights.",
    };
  }
}
