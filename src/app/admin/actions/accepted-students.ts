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

function sanitizePhotoPosition(pos?: string | null): string {
  const val = (pos ?? "").trim();
  if (!val) return "50% 20%";
  if (!/^[a-zA-Z0-9%\s.-]{2,40}$/.test(val)) return "50% 20%";
  return val;
}

export async function saveAcceptedStudentAction(input: {
  id?: number;
  slug?: string;
  studentName: string;
  universityName: string;
  courseName: string;
  destinationLabel?: string | null;
  photoUrl: string;
  photoAlt: string;
  photoPublicId?: string | null;
  photoPosition?: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminAction();

    const studentName = input.studentName.trim();
    const universityName = input.universityName.trim();
    const courseName = input.courseName.trim();
    const photoUrl = input.photoUrl.trim();
    const photoAlt = (input.photoAlt ?? "").trim() || `Portrait of ${studentName}`;
    const destinationLabel = (input.destinationLabel ?? "").trim() || null;

    if (!studentName || studentName.length > 150) {
      return { ok: false, message: "Student name is required (150 characters max)." };
    }
    if (!universityName || universityName.length > 220) {
      return { ok: false, message: "University name is required (220 characters max)." };
    }
    if (!courseName || courseName.length > 220) {
      return { ok: false, message: "Course / program name is required (220 characters max)." };
    }

    const imgErr = validateImageUrl(photoUrl, true);
    if (imgErr) return { ok: false, message: imgErr };

    const slug = slugify(
      input.slug?.trim() || `${studentName}-${universityName}`,
    );
    if (!isValidSlug(slug)) {
      return {
        ok: false,
        message: "Slug must contain lowercase letters, numbers, and hyphens.",
      };
    }

    const photoPosition = sanitizePhotoPosition(input.photoPosition);
    const resolvedPhotoPublicId = await resolvePublicIdForImageUrl(
      photoUrl,
      input.photoPublicId,
    );
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    let savedId = input.id;
    interface SlugRow extends RowDataPacket {
      id: number;
    }

    if (savedId) {
      const idNum = parsePositiveInt(savedId);
      if (!idNum) return { ok: false, message: "Invalid accepted student record ID." };

      interface PrevMediaRow extends RowDataPacket {
        photo_url: string;
        photo_public_id: string | null;
      }
      const prevRows = await query<PrevMediaRow[]>(
        "SELECT photo_url, photo_public_id FROM accepted_students WHERE id = ? LIMIT 1",
        [idNum],
      );
      if (prevRows.length === 0) {
        return { ok: false, message: "Accepted student record not found." };
      }
      const prevMedia = prevRows[0];

      const existing = await query<SlugRow[]>(
        "SELECT id FROM accepted_students WHERE slug = ? AND id <> ? LIMIT 1",
        [slug, idNum],
      );
      if (existing.length > 0) {
        return {
          ok: false,
          message: `Another accepted student record already uses the slug "${slug}".`,
        };
      }

      await execute(
        `UPDATE accepted_students
         SET slug = ?, student_name = ?, university_name = ?, course_name = ?, destination_label = ?,
             photo_url = ?, photo_alt = ?, photo_public_id = ?, photo_position = ?,
             display_order = ?, is_active = ?
         WHERE id = ?`,
        [
          slug,
          studentName,
          universityName,
          courseName,
          destinationLabel,
          photoUrl,
          photoAlt,
          resolvedPhotoPublicId,
          photoPosition,
          displayOrder,
          isActive,
          idNum,
        ],
      );
      savedId = idNum;

      await cleanupReplacedMediaAsset({
        oldUrl: prevMedia.photo_url,
        oldPublicId: prevMedia.photo_public_id,
        newUrl: photoUrl,
        newPublicId: resolvedPhotoPublicId,
        contextLabel: `accepted_students#${idNum}`,
      });
    } else {
      // Ensure unique slug on quick repeated creations
      let uniqueSlug = slug;
      const existing = await query<SlugRow[]>(
        "SELECT id FROM accepted_students WHERE slug = ? LIMIT 1",
        [uniqueSlug],
      );
      if (existing.length > 0) {
        uniqueSlug = `${slug.slice(0, 128)}-${Date.now().toString(36)}`;
      }

      const res = await execute(
        `INSERT INTO accepted_students
         (slug, student_name, university_name, course_name, destination_label, photo_url, photo_alt, photo_public_id, photo_position, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uniqueSlug,
          studentName,
          universityName,
          courseName,
          destinationLabel,
          photoUrl,
          photoAlt,
          resolvedPhotoPublicId,
          photoPosition,
          displayOrder,
          isActive,
        ],
      );
      savedId = res.insertId;
    }

    invalidatePublicCaches(
      [CACHE_TAGS.acceptedStudents],
      ["/"],
    );
    revalidatePath("/admin/accepted-students");
    return {
      ok: true,
      message: `Saved acceptance card for "${studentName}".`,
      data: { id: savedId },
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save accepted student record.",
    };
  }
}

export async function toggleAcceptedStudentActiveAction(
  id: number,
  isActive: boolean,
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const idNum = parsePositiveInt(id);
    if (!idNum) return { ok: false, message: "Invalid accepted student ID." };

    await execute("UPDATE accepted_students SET is_active = ? WHERE id = ?", [
      isActive ? 1 : 0,
      idNum,
    ]);

    invalidatePublicCaches([CACHE_TAGS.acceptedStudents], ["/"]);
    revalidatePath("/admin/accepted-students");
    return {
      ok: true,
      message: isActive ? "Accepted student published." : "Accepted student unpublished.",
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update visibility.",
    };
  }
}

export async function moveAcceptedStudentOrderAction(
  id: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const idNum = parsePositiveInt(id);
    if (!idNum) return { ok: false, message: "Invalid accepted student ID." };

    interface OrderRow extends RowDataPacket {
      id: number;
      display_order: number;
    }

    await withTransaction(async (conn) => {
      const [rows] = await conn.query<OrderRow[]>(
        "SELECT id, display_order FROM accepted_students ORDER BY display_order ASC, id ASC FOR UPDATE",
      );
      const idx = rows.findIndex((r) => Number(r.id) === idNum);
      if (idx === -1) return;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= rows.length) return;

      const reordered = [...rows];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);

      for (let i = 0; i < reordered.length; i += 1) {
        await conn.execute("UPDATE accepted_students SET display_order = ? WHERE id = ?", [
          i + 1,
          reordered[i].id,
        ]);
      }
    });

    invalidatePublicCaches([CACHE_TAGS.acceptedStudents], ["/"]);
    revalidatePath("/admin/accepted-students");
    return { ok: true, message: "Accepted students order updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder accepted students.",
    };
  }
}

export async function deleteAcceptedStudentAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const idNum = parsePositiveInt(id);
    if (!idNum) return { ok: false, message: "Invalid accepted student ID." };

    interface PrevMediaRow extends RowDataPacket {
      photo_url: string;
      photo_public_id: string | null;
    }
    const prevRows = await query<PrevMediaRow[]>(
      "SELECT photo_url, photo_public_id FROM accepted_students WHERE id = ? LIMIT 1",
      [idNum],
    );

    await execute("DELETE FROM accepted_students WHERE id = ?", [idNum]);

    if (prevRows.length > 0) {
      await cleanupReplacedMediaAsset({
        oldUrl: prevRows[0].photo_url,
        oldPublicId: prevRows[0].photo_public_id,
        contextLabel: `accepted_students#${idNum} (deleted)`,
      });
    }

    invalidatePublicCaches([CACHE_TAGS.acceptedStudents], ["/"]);
    revalidatePath("/admin/accepted-students");
    return { ok: true, message: "Accepted student record deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete accepted student record.",
    };
  }
}
