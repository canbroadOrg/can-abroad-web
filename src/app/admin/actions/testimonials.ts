"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query, withTransaction } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  isValidSlug,
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
  validateImageUrl,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function saveTestimonialAction(input: {
  id?: number;
  studentName: string;
  slug: string;
  quote: string;
  destinationLabel?: string | null;
  universityLabel?: string | null;
  courseName?: string | null;
  photoUrl: string;
  photoAlt: string;
  photoPublicId?: string | null;
  photoPosition: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminAction();

    const studentName = input.studentName.trim();
    const slug = slugify(input.slug || studentName);
    const quote = input.quote.trim();
    const destinationLabel = (input.destinationLabel ?? "").trim() || null;
    const universityLabel = (input.universityLabel ?? "").trim() || null;
    const courseName = (input.courseName ?? "").trim() || null;
    const photoUrl = input.photoUrl.trim();
    const photoAlt = input.photoAlt.trim() || `Portrait of student ${studentName}`;
    const photoPosition = input.photoPosition.trim() || "50% 25%";
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    if (!studentName) return { ok: false, message: "Student name is required." };
    if (!isValidSlug(slug)) return { ok: false, message: "Invalid slug." };
    if (!quote) return { ok: false, message: "Testimonial quote is required." };
    const imgErr = validateImageUrl(photoUrl, true);
    if (imgErr) return { ok: false, message: imgErr };

    const photoPublicId = await resolvePublicIdForImageUrl(photoUrl, input.photoPublicId);

    interface Row extends RowDataPacket {
      id: number;
    }
    const dup = await query<Row[]>("SELECT id FROM testimonials WHERE slug = ? LIMIT 1", [slug]);

    if (input.id) {
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Slug "${slug}" is already used.` };
      }

      interface PrevMediaRow extends RowDataPacket {
        photo_url: string;
        photo_public_id: string | null;
      }
      const prevRows = await query<PrevMediaRow[]>(
        "SELECT photo_url, photo_public_id FROM testimonials WHERE id = ? LIMIT 1",
        [input.id],
      );
      if (prevRows.length === 0) {
        return { ok: false, message: "Testimonial record not found." };
      }

      await execute(
        `UPDATE testimonials
         SET slug = ?, student_name = ?, quote = ?, destination_label = ?, university_label = ?, course_name = ?,
             photo_url = ?, photo_alt = ?, photo_public_id = ?, photo_position = ?, is_active = ?, display_order = ?
         WHERE id = ?`,
        [
          slug,
          studentName,
          quote,
          destinationLabel,
          universityLabel,
          courseName,
          photoUrl,
          photoAlt,
          photoPublicId,
          photoPosition,
          isActive,
          displayOrder,
          input.id,
        ],
      );

      await cleanupReplacedMediaAsset({
        oldUrl: prevRows[0].photo_url,
        oldPublicId: prevRows[0].photo_public_id,
        newUrl: photoUrl,
        newPublicId: photoPublicId,
        contextLabel: `testimonials#${input.id}`,
      });

      invalidatePublicCaches([CACHE_TAGS.testimonials], ["/", "/success-stories"]);
      revalidatePath("/admin/testimonials");
      return { ok: true, message: `Testimonial for "${studentName}" updated.`, data: { id: input.id } };
    }

    if (dup.length > 0) return { ok: false, message: `Slug "${slug}" already exists.` };

    const res = await execute(
      `INSERT INTO testimonials
        (slug, student_name, quote, destination_label, university_label, course_name, photo_url, photo_alt, photo_public_id, photo_position, is_active, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        studentName,
        quote,
        destinationLabel,
        universityLabel,
        courseName,
        photoUrl,
        photoAlt,
        photoPublicId,
        photoPosition,
        isActive,
        displayOrder,
      ],
    );

    invalidatePublicCaches([CACHE_TAGS.testimonials], ["/", "/success-stories"]);
    revalidatePath("/admin/testimonials");
    return {
      ok: true,
      message: `Testimonial for "${studentName}" created.`,
      data: { id: Number(res.insertId) },
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save testimonial.",
    };
  }
}

export async function toggleTestimonialActiveAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const tId = parsePositiveInt(id);
    if (!tId) return { ok: false, message: "Invalid testimonial ID." };

    interface Row extends RowDataPacket {
      is_active: number;
    }
    const rows = await query<Row[]>("SELECT is_active FROM testimonials WHERE id = ? LIMIT 1", [tId]);
    if (rows.length === 0) return { ok: false, message: "Testimonial not found." };

    const nextActive = rows[0].is_active ? 0 : 1;
    await execute("UPDATE testimonials SET is_active = ? WHERE id = ?", [nextActive, tId]);

    invalidatePublicCaches([CACHE_TAGS.testimonials], ["/", "/success-stories"]);
    revalidatePath("/admin/testimonials");
    return { ok: true, message: nextActive ? "Testimonial activated." : "Testimonial hidden." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to toggle testimonial status.",
    };
  }
}

export async function deleteTestimonialAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const tId = parsePositiveInt(id);
    if (!tId) return { ok: false, message: "Invalid testimonial ID." };

    interface PrevMediaRow extends RowDataPacket {
      photo_url: string;
      photo_public_id: string | null;
    }
    const prevRows = await query<PrevMediaRow[]>(
      "SELECT photo_url, photo_public_id FROM testimonials WHERE id = ? LIMIT 1",
      [tId],
    );

    await execute("DELETE FROM testimonials WHERE id = ?", [tId]);

    if (prevRows.length > 0) {
      await cleanupReplacedMediaAsset({
        oldUrl: prevRows[0].photo_url,
        oldPublicId: prevRows[0].photo_public_id,
        contextLabel: `testimonials#${tId} (deleted)`,
      });
    }

    invalidatePublicCaches([CACHE_TAGS.testimonials], ["/", "/success-stories"]);
    revalidatePath("/admin/testimonials");
    return { ok: true, message: "Testimonial deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete testimonial.",
    };
  }
}

export async function moveTestimonialOrderAction(
  id: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const tId = parsePositiveInt(id);
    if (!tId) return { ok: false, message: "Invalid testimonial ID." };

    interface Row extends RowDataPacket {
      id: number;
    }
    const all = await query<Row[]>("SELECT id FROM testimonials ORDER BY display_order ASC, id ASC");
    const idx = all.findIndex((r) => Number(r.id) === tId);
    if (idx === -1) return { ok: false, message: "Testimonial not found." };
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= all.length) return { ok: true, message: "Order unchanged." };

    const list = [...all];
    const [moved] = list.splice(idx, 1);
    list.splice(swapIdx, 0, moved);

    await withTransaction(async (conn) => {
      for (let i = 0; i < list.length; i += 1) {
        await conn.execute("UPDATE testimonials SET display_order = ? WHERE id = ?", [
          i + 1,
          list[i].id,
        ]);
      }
    });

    invalidatePublicCaches([CACHE_TAGS.testimonials], ["/", "/success-stories"]);
    revalidatePath("/admin/testimonials");
    return { ok: true, message: "Testimonial order updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder testimonials.",
    };
  }
}
