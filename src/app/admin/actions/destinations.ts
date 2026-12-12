"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query, withTransaction } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { CACHE_TAGS, destinationTag, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  isValidSlug,
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
  validateImageUrl,
} from "@/lib/admin-validation";

export interface ActionResult<T = unknown> {
  ok: boolean;
  message: string;
  data?: T;
}

export async function saveDestinationAction(input: {
  id?: number;
  name: string;
  slug: string;
  ctaLabel: string;
  summary: string;
  imageUrl: string;
  imageAlt: string;
  imagePublicId?: string | null;
  capital: string;
  language: string;
  currency: string;
  articleTitle: string;
  seoTitle?: string;
  seoDescription?: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult<{ id: number; slug: string }>> {
  try {
    await requireAdminAction();

    const name = input.name.trim();
    const slug = slugify(input.slug || input.name);
    const ctaLabel = input.ctaLabel.trim() || `Explore ${name}`;
    const summary = input.summary.trim();
    const imageUrl = input.imageUrl.trim();
    const imageAlt = input.imageAlt.trim();
    const capital = input.capital.trim();
    const language = input.language.trim();
    const currency = input.currency.trim();
    const articleTitle = input.articleTitle.trim();
    const seoTitle = (input.seoTitle ?? "").trim() || null;
    const seoDescription = (input.seoDescription ?? "").trim() || null;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    if (!name || name.length < 2) return { ok: false, message: "Destination name is required." };
    if (!isValidSlug(slug)) return { ok: false, message: "Please provide a valid URL slug." };
    if (!summary) return { ok: false, message: "Summary is required." };
    const imgErr = validateImageUrl(imageUrl, true);
    if (imgErr) return { ok: false, message: imgErr };
    if (!imageAlt) return { ok: false, message: "Image alt text is required." };
    if (!capital || !language || !currency) {
      return { ok: false, message: "Capital, language, and currency are required." };
    }
    if (!articleTitle) return { ok: false, message: "Guide article title is required." };

    const imagePublicId = await resolvePublicIdForImageUrl(imageUrl, input.imagePublicId);

    interface SlugCheckRow extends RowDataPacket {
      id: number;
      slug: string;
      image_url: string;
      image_public_id: string | null;
    }

    const dupRows = await query<SlugCheckRow[]>(
      "SELECT id, slug, image_url, image_public_id FROM destinations WHERE slug = ? LIMIT 1",
      [slug],
    );

    if (input.id) {
      const existingById = await query<SlugCheckRow[]>(
        "SELECT id, slug, image_url, image_public_id FROM destinations WHERE id = ? LIMIT 1",
        [input.id],
      );
      if (existingById.length === 0) {
        return { ok: false, message: "Destination record was not found." };
      }
      if (dupRows.length > 0 && Number(dupRows[0].id) !== input.id) {
        return { ok: false, message: `Another destination already uses slug "${slug}".` };
      }

      const oldSlug = existingById[0].slug;
      await execute(
        `UPDATE destinations
         SET slug = ?, name = ?, cta_label = ?, summary = ?, image_url = ?, image_alt = ?, image_public_id = ?,
             capital = ?, language = ?, currency = ?, article_title = ?,
             seo_title = ?, seo_description = ?, display_order = ?, is_active = ?
         WHERE id = ?`,
        [
          slug,
          name,
          ctaLabel,
          summary,
          imageUrl,
          imageAlt,
          imagePublicId,
          capital,
          language,
          currency,
          articleTitle,
          seoTitle,
          seoDescription,
          displayOrder,
          isActive,
          input.id,
        ],
      );

      await cleanupReplacedMediaAsset({
        oldUrl: existingById[0].image_url,
        oldPublicId: existingById[0].image_public_id,
        newUrl: imageUrl,
        newPublicId: imagePublicId,
        contextLabel: `destinations#${input.id}`,
      });

      invalidatePublicCaches(
        [
          CACHE_TAGS.destinations,
          CACHE_TAGS.navigation,
          CACHE_TAGS.intakes,
          CACHE_TAGS.courses,
          CACHE_TAGS.universities,
          destinationTag(slug),
          ...(oldSlug !== slug ? [destinationTag(oldSlug)] : []),
        ],
        [
          "/",
          "/destinations",
          "/courses",
          "/universities",
          "/intakes",
          "/sitemap.xml",
          `/destinations/${slug}`,
          ...(oldSlug !== slug ? [`/destinations/${oldSlug}`] : []),
        ],
      );
      revalidatePath("/admin/destinations");
    revalidatePath("/admin/intakes");
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    revalidatePath("/admin/events");
    revalidatePath("/admin/enquiries");
      revalidatePath(`/admin/destinations/${input.id}`);

      return { ok: true, message: `Destination "${name}" saved.`, data: { id: input.id, slug } };
    }

    if (dupRows.length > 0) {
      return { ok: false, message: `Destination slug "${slug}" already exists.` };
    }

    const res = await execute(
      `INSERT INTO destinations
        (slug, name, cta_label, summary, image_url, image_alt, image_public_id, capital, language, currency,
         article_title, seo_title, seo_description, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        name,
        ctaLabel,
        summary,
        imageUrl,
        imageAlt,
        imagePublicId,
        capital,
        language,
        currency,
        articleTitle,
        seoTitle,
        seoDescription,
        displayOrder,
        isActive,
      ],
    );

    const newId = Number(res.insertId);
    invalidatePublicCaches(
      [
        CACHE_TAGS.destinations,
        CACHE_TAGS.navigation,
        CACHE_TAGS.intakes,
        destinationTag(slug),
      ],
      ["/", "/destinations", "/courses", "/universities", "/sitemap.xml", `/destinations/${slug}`],
    );
    revalidatePath("/admin/destinations");
    revalidatePath("/admin/intakes");
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    revalidatePath("/admin/events");
    revalidatePath("/admin/enquiries");

    return { ok: true, message: `Destination "${name}" created.`, data: { id: newId, slug } };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save destination.",
    };
  }
}

export async function toggleDestinationActiveAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const destId = parsePositiveInt(id);
    if (!destId) return { ok: false, message: "Invalid destination ID." };

    interface DestInfoRow extends RowDataPacket {
      slug: string;
      is_active: number;
    }
    const rows = await query<DestInfoRow[]>(
      "SELECT slug, is_active FROM destinations WHERE id = ? LIMIT 1",
      [destId],
    );
    if (rows.length === 0) return { ok: false, message: "Destination not found." };

    const nextActive = rows[0].is_active ? 0 : 1;
    await execute("UPDATE destinations SET is_active = ? WHERE id = ?", [nextActive, destId]);

    invalidatePublicCaches(
      [
        CACHE_TAGS.destinations,
        CACHE_TAGS.navigation,
        CACHE_TAGS.intakes,
        CACHE_TAGS.courses,
        CACHE_TAGS.universities,
        destinationTag(rows[0].slug),
      ],
      ["/", "/destinations", "/courses", "/universities", "/intakes", `/destinations/${rows[0].slug}`],
    );
    revalidatePath("/admin/destinations");
    revalidatePath("/admin/intakes");
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    revalidatePath("/admin/events");
    revalidatePath("/admin/enquiries");
    return {
      ok: true,
      message: nextActive ? "Destination activated." : "Destination deactivated.",
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update destination status.",
    };
  }
}

export async function deleteDestinationAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const destId = parsePositiveInt(id);
    if (!destId) return { ok: false, message: "Invalid destination ID." };

    interface DestRow extends RowDataPacket {
      slug: string;
      name: string;
      image_url: string;
      image_public_id: string | null;
    }
    const rows = await query<DestRow[]>(
      "SELECT slug, name, image_url, image_public_id FROM destinations WHERE id = ? LIMIT 1",
      [destId],
    );
    if (rows.length === 0) return { ok: false, message: "Destination not found." };

    try {
      await execute("DELETE FROM destinations WHERE id = ?", [destId]);
    } catch {
      return {
        ok: false,
        message:
          "Cannot delete this destination while partner universities or courses reference it. Remove or reassign those records first, or deactivate the destination instead.",
      };
    }

    await cleanupReplacedMediaAsset({
      oldUrl: rows[0].image_url,
      oldPublicId: rows[0].image_public_id,
      contextLabel: `destinations#${destId} (deleted)`,
    });

    invalidatePublicCaches(
      [
        CACHE_TAGS.destinations,
        CACHE_TAGS.navigation,
        CACHE_TAGS.intakes,
        destinationTag(rows[0].slug),
      ],
      ["/", "/destinations", "/courses", "/universities", "/intakes", "/sitemap.xml"],
    );
    revalidatePath("/admin/destinations");
    revalidatePath("/admin/intakes");
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    revalidatePath("/admin/events");
    revalidatePath("/admin/enquiries");
    return { ok: true, message: `Destination "${rows[0].name}" deleted.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete destination.",
    };
  }
}

export async function moveDestinationOrderAction(
  id: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const destId = parsePositiveInt(id);
    if (!destId) return { ok: false, message: "Invalid destination ID." };

    interface OrderRow extends RowDataPacket {
      id: number;
      slug: string;
      display_order: number;
    }

    const all = await query<OrderRow[]>(
      "SELECT id, slug, display_order FROM destinations ORDER BY display_order ASC, id ASC",
    );
    const idx = all.findIndex((d) => Number(d.id) === destId);
    if (idx === -1) return { ok: false, message: "Destination not found." };
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= all.length) {
      return { ok: true, message: "Order unchanged." };
    }

    const reordered = [...all];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    await withTransaction(async (conn) => {
      for (let i = 0; i < reordered.length; i += 1) {
        await conn.execute("UPDATE destinations SET display_order = ? WHERE id = ?", [
          i + 1,
          reordered[i].id,
        ]);
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.destinations, CACHE_TAGS.navigation],
      ["/", "/destinations", "/courses", "/universities"],
    );
    revalidatePath("/admin/destinations");
    revalidatePath("/admin/intakes");
    revalidatePath("/admin/universities");
    revalidatePath("/admin/courses");
    revalidatePath("/admin/events");
    revalidatePath("/admin/enquiries");
    return { ok: true, message: "Destination display order updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder destination.",
    };
  }
}

export async function saveDestinationSectionAction(input: {
  destinationId: number;
  sectionId?: number;
  heading: string;
  body: string;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const destId = parsePositiveInt(input.destinationId);
    if (!destId) return { ok: false, message: "Invalid destination ID." };

    const heading = input.heading.trim();
    const body = input.body.trim();
    if (!heading || !body) {
      return { ok: false, message: "Section heading and body content are required." };
    }

    interface DestRow extends RowDataPacket {
      slug: string;
    }
    const destRows = await query<DestRow[]>(
      "SELECT slug FROM destinations WHERE id = ? LIMIT 1",
      [destId],
    );
    if (destRows.length === 0) return { ok: false, message: "Destination not found." };

    if (input.sectionId) {
      const secId = parsePositiveInt(input.sectionId);
      if (!secId) return { ok: false, message: "Invalid section ID." };
      await execute(
        "UPDATE destination_sections SET heading = ?, body = ? WHERE id = ? AND destination_id = ?",
        [heading, body, secId, destId],
      );
    } else {
      interface MaxRow extends RowDataPacket {
        max_order: number | null;
      }
      const maxRows = await query<MaxRow[]>(
        "SELECT MAX(display_order) AS max_order FROM destination_sections WHERE destination_id = ?",
        [destId],
      );
      const nextOrder = Number(maxRows[0]?.max_order ?? 0) + 1;
      await execute(
        "INSERT INTO destination_sections (destination_id, heading, body, display_order) VALUES (?, ?, ?, ?)",
        [destId, heading, body, nextOrder],
      );
    }

    invalidatePublicCaches(
      [CACHE_TAGS.destinations, destinationTag(destRows[0].slug)],
      [`/destinations/${destRows[0].slug}`],
    );
    revalidatePath(`/admin/destinations/${destId}`);
    return { ok: true, message: input.sectionId ? "Guide section updated." : "Guide section added." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save guide section.",
    };
  }
}

export async function deleteDestinationSectionAction(
  destinationId: number,
  sectionId: number,
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const destId = parsePositiveInt(destinationId);
    const secId = parsePositiveInt(sectionId);
    if (!destId || !secId) return { ok: false, message: "Invalid section parameters." };

    interface DestRow extends RowDataPacket {
      slug: string;
    }
    const destRows = await query<DestRow[]>(
      "SELECT slug FROM destinations WHERE id = ? LIMIT 1",
      [destId],
    );
    if (destRows.length === 0) return { ok: false, message: "Destination not found." };

    await withTransaction(async (conn) => {
      await conn.execute("DELETE FROM destination_sections WHERE id = ? AND destination_id = ?", [
        secId,
        destId,
      ]);

      interface SecRow extends RowDataPacket {
        id: number;
      }
      const [remaining] = await conn.execute<SecRow[]>(
        "SELECT id FROM destination_sections WHERE destination_id = ? ORDER BY display_order ASC, id ASC",
        [destId],
      );
      await conn.execute(
        "UPDATE destination_sections SET display_order = display_order + 10000 WHERE destination_id = ?",
        [destId],
      );
      for (let i = 0; i < remaining.length; i += 1) {
        await conn.execute("UPDATE destination_sections SET display_order = ? WHERE id = ?", [
          i + 1,
          remaining[i].id,
        ]);
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.destinations, destinationTag(destRows[0].slug)],
      [`/destinations/${destRows[0].slug}`],
    );
    revalidatePath(`/admin/destinations/${destId}`);
    return { ok: true, message: "Guide section deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete guide section.",
    };
  }
}

export async function moveDestinationSectionAction(
  destinationId: number,
  sectionId: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const destId = parsePositiveInt(destinationId);
    const secId = parsePositiveInt(sectionId);
    if (!destId || !secId) return { ok: false, message: "Invalid parameters." };

    interface DestRow extends RowDataPacket {
      slug: string;
    }
    const destRows = await query<DestRow[]>(
      "SELECT slug FROM destinations WHERE id = ? LIMIT 1",
      [destId],
    );
    if (destRows.length === 0) return { ok: false, message: "Destination not found." };

    await withTransaction(async (conn) => {
      interface SecRow extends RowDataPacket {
        id: number;
      }
      const [rows] = await conn.execute<SecRow[]>(
        "SELECT id FROM destination_sections WHERE destination_id = ? ORDER BY display_order ASC, id ASC",
        [destId],
      );
      const idx = rows.findIndex((r) => Number(r.id) === secId);
      if (idx === -1) return;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= rows.length) return;

      const list = [...rows];
      const [moved] = list.splice(idx, 1);
      list.splice(swapIdx, 0, moved);

      // Offset first to respect unique (destination_id, display_order)
      await conn.execute(
        "UPDATE destination_sections SET display_order = display_order + 10000 WHERE destination_id = ?",
        [destId],
      );
      for (let i = 0; i < list.length; i += 1) {
        await conn.execute("UPDATE destination_sections SET display_order = ? WHERE id = ?", [
          i + 1,
          list[i].id,
        ]);
      }
    });

    invalidatePublicCaches(
      [CACHE_TAGS.destinations, destinationTag(destRows[0].slug)],
      [`/destinations/${destRows[0].slug}`],
    );
    revalidatePath(`/admin/destinations/${destId}`);
    return { ok: true, message: "Guide sections reordered." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder sections.",
    };
  }
}

export async function saveDestinationIntakeAction(input: {
  destinationId: number;
  seasons: string;
  notes?: string;
  disclaimer?: string;
  isFeatured: boolean;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const destId = parsePositiveInt(input.destinationId);
    if (!destId) return { ok: false, message: "Invalid destination ID." };
    const seasons = input.seasons.trim();
    if (!seasons) return { ok: false, message: "Intake seasons text is required." };

    interface DestRow extends RowDataPacket {
      slug: string;
    }
    const destRows = await query<DestRow[]>(
      "SELECT slug FROM destinations WHERE id = ? LIMIT 1",
      [destId],
    );
    if (destRows.length === 0) return { ok: false, message: "Destination not found." };

    interface ExistingRow extends RowDataPacket {
      id: number;
    }
    const existing = await query<ExistingRow[]>(
      "SELECT id FROM intakes WHERE destination_id = ? LIMIT 1",
      [destId],
    );

    const notes = (input.notes ?? "").trim() || null;
    const disclaimer = (input.disclaimer ?? "").trim() || null;
    const isFeatured = input.isFeatured ? 1 : 0;
    const isActive = input.isActive ? 1 : 0;

    if (existing.length > 0) {
      await execute(
        `UPDATE intakes
         SET seasons = ?, notes = ?, disclaimer = ?, is_featured = ?, is_active = ?
         WHERE destination_id = ?`,
        [seasons, notes, disclaimer, isFeatured, isActive, destId],
      );
    } else {
      await execute(
        `INSERT INTO intakes (destination_id, seasons, notes, disclaimer, is_featured, is_active, display_order)
         VALUES (?, ?, ?, ?, ?, ?, 99)`,
        [destId, seasons, notes, disclaimer, isFeatured, isActive],
      );
    }

    invalidatePublicCaches(
      [CACHE_TAGS.intakes, CACHE_TAGS.destinations, destinationTag(destRows[0].slug)],
      ["/", "/intakes", "/courses", `/destinations/${destRows[0].slug}`],
    );
    revalidatePath(`/admin/destinations/${destId}`);
    revalidatePath("/admin/intakes");
    return { ok: true, message: "Destination intake information saved." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save intake.",
    };
  }
}
