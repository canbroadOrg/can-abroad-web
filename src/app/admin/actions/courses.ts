"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  isValidSlug,
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function saveCourseAction(input: {
  id?: number;
  title: string;
  slug: string;
  destinationId: number;
  studyLevelId: number;
  studyAreaId: number;
  universityId?: number | null;
  duration?: string | null;
  intakeMonths?: string | null;
  tuitionNote?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  imagePublicId?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminAction();

    const title = input.title.trim();
    const slug = slugify(input.slug || title);
    const destinationId = parsePositiveInt(input.destinationId);
    const studyLevelId = parsePositiveInt(input.studyLevelId);
    const studyAreaId = parsePositiveInt(input.studyAreaId);
    const universityId = input.universityId ? parsePositiveInt(input.universityId) : null;
    const duration = (input.duration ?? "").trim() || null;
    const intakeMonths = (input.intakeMonths ?? "").trim() || null;
    const tuitionNote = (input.tuitionNote ?? "").trim() || null;
    const description = (input.description ?? "").trim() || null;
    const imageUrl = (input.imageUrl ?? "").trim() || null;
    const imageAlt = (input.imageAlt ?? "").trim() || null;
    const imagePublicId = (input.imagePublicId ?? "").trim() || null;
    const isFeatured = input.isFeatured ? 1 : 0;
    const isActive = input.isActive ? 1 : 0;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);

    if (!title) return { ok: false, message: "Course title is required." };
    if (!isValidSlug(slug)) return { ok: false, message: "Please provide a valid URL slug." };
    if (!destinationId || !studyLevelId || !studyAreaId) {
      return { ok: false, message: "Destination, study level, and study area are required." };
    }

    // Validate foreign keys explicitly
    interface ExistsRow extends RowDataPacket {
      id: number;
    }
    const [destRows, lvlRows, areaRows] = await Promise.all([
      query<ExistsRow[]>("SELECT id FROM destinations WHERE id = ? LIMIT 1", [destinationId]),
      query<ExistsRow[]>("SELECT id FROM study_levels WHERE id = ? LIMIT 1", [studyLevelId]),
      query<ExistsRow[]>("SELECT id FROM study_areas WHERE id = ? LIMIT 1", [studyAreaId]),
    ]);

    if (destRows.length === 0) return { ok: false, message: "Invalid destination selected." };
    if (lvlRows.length === 0) return { ok: false, message: "Invalid study level selected." };
    if (areaRows.length === 0) return { ok: false, message: "Invalid study area selected." };

    if (universityId) {
      const uniRows = await query<ExistsRow[]>(
        "SELECT id FROM partner_universities WHERE id = ? LIMIT 1",
        [universityId],
      );
      if (uniRows.length === 0) return { ok: false, message: "Invalid university selected." };
    }

    const dup = await query<ExistsRow[]>("SELECT id FROM courses WHERE slug = ? LIMIT 1", [slug]);

    if (input.id) {
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Another course already uses slug "${slug}".` };
      }
      await execute(
        `UPDATE courses
         SET slug = ?, title = ?, destination_id = ?, study_level_id = ?, study_area_id = ?,
             university_id = ?, duration = ?, intake_months = ?, tuition_note = ?, description = ?,
             image_url = ?, image_alt = ?, image_public_id = ?,
             is_featured = ?, is_active = ?, display_order = ?
         WHERE id = ?`,
        [
          slug,
          title,
          destinationId,
          studyLevelId,
          studyAreaId,
          universityId,
          duration,
          intakeMonths,
          tuitionNote,
          description,
          imageUrl,
          imageAlt,
          imagePublicId,
          isFeatured,
          isActive,
          displayOrder,
          input.id,
        ],
      );
      invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses"]);
      revalidatePath("/admin/courses");
      return { ok: true, message: `Course "${title}" updated.`, data: { id: input.id } };
    }

    if (dup.length > 0) return { ok: false, message: `Course slug "${slug}" already exists.` };

    const res = await execute(
      `INSERT INTO courses
        (slug, title, destination_id, study_level_id, study_area_id, university_id,
         duration, intake_months, tuition_note, description, image_url, image_alt, image_public_id,
         is_featured, is_active, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        title,
        destinationId,
        studyLevelId,
        studyAreaId,
        universityId,
        duration,
        intakeMonths,
        tuitionNote,
        description,
        imageUrl,
        imageAlt,
        imagePublicId,
        isFeatured,
        isActive,
        displayOrder,
      ],
    );

    invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses"]);
    revalidatePath("/admin/courses");
    return {
      ok: true,
      message: `Course "${title}" created.`,
      data: { id: Number(res.insertId) },
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to save course." };
  }
}

export async function toggleCourseFieldAction(
  id: number,
  field: "is_active" | "is_featured",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const courseId = parsePositiveInt(id);
    if (!courseId) return { ok: false, message: "Invalid course ID." };

    interface Row extends RowDataPacket {
      is_active: number;
      is_featured: number;
    }
    const rows = await query<Row[]>(
      "SELECT is_active, is_featured FROM courses WHERE id = ? LIMIT 1",
      [courseId],
    );
    if (rows.length === 0) return { ok: false, message: "Course not found." };

    const col = field === "is_featured" ? "is_featured" : "is_active";
    const nextVal = rows[0][col] ? 0 : 1;
    await execute(`UPDATE courses SET ${col} = ? WHERE id = ?`, [nextVal, courseId]);

    invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses"]);
    revalidatePath("/admin/courses");
    return { ok: true, message: "Course updated." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to update course." };
  }
}

export async function deleteCourseAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const courseId = parsePositiveInt(id);
    if (!courseId) return { ok: false, message: "Invalid course ID." };

    await execute("DELETE FROM courses WHERE id = ?", [courseId]);
    invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses"]);
    revalidatePath("/admin/courses");
    return { ok: true, message: "Course deleted." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to delete course." };
  }
}

export async function saveStudyLevelAction(input: {
  id?: number;
  name: string;
  slug: string;
  shortCode: string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const name = input.name.trim();
    const slug = slugify(input.slug || name);
    const shortCode = input.shortCode.trim().slice(0, 32) || slug.toUpperCase();
    const description = (input.description ?? "").trim() || null;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    if (!name || !isValidSlug(slug)) {
      return { ok: false, message: "Study level name and valid slug are required." };
    }

    interface Row extends RowDataPacket {
      id: number;
    }
    const dup = await query<Row[]>("SELECT id FROM study_levels WHERE slug = ? LIMIT 1", [slug]);

    if (input.id) {
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Slug "${slug}" already exists.` };
      }
      await execute(
        `UPDATE study_levels SET slug = ?, name = ?, short_code = ?, description = ?, display_order = ?, is_active = ? WHERE id = ?`,
        [slug, name, shortCode, description, displayOrder, isActive, input.id],
      );
    } else {
      if (dup.length > 0) return { ok: false, message: `Slug "${slug}" already exists.` };
      await execute(
        `INSERT INTO study_levels (slug, name, short_code, description, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)`,
        [slug, name, shortCode, description, displayOrder, isActive],
      );
    }

    invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses", "/destinations"]);
    revalidatePath("/admin/courses");
    return { ok: true, message: `Study level "${name}" saved.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save study level.",
    };
  }
}

export async function deleteStudyLevelAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const levelId = parsePositiveInt(id);
    if (!levelId) return { ok: false, message: "Invalid study level ID." };

    try {
      await execute("DELETE FROM study_levels WHERE id = ?", [levelId]);
    } catch {
      return {
        ok: false,
        message: "Cannot delete this study level while courses reference it.",
      };
    }

    invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses"]);
    revalidatePath("/admin/courses");
    return { ok: true, message: "Study level deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete study level.",
    };
  }
}

export async function saveStudyAreaAction(input: {
  id?: number;
  label: string;
  slug: string;
  description: string;
  iconName: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  imagePublicId?: string | null;
  displayOrder: number;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const label = input.label.trim();
    const slug = slugify(input.slug || label);
    const description = input.description.trim();
    const iconName = input.iconName.trim() || "Compass";
    const imageUrl = (input.imageUrl ?? "").trim() || null;
    const imageAlt = (input.imageAlt ?? "").trim() || null;
    const imagePublicId = (input.imagePublicId ?? "").trim() || null;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);
    const isActive = input.isActive ? 1 : 0;

    if (!label || !isValidSlug(slug) || !description) {
      return { ok: false, message: "Label, valid slug, and description are required." };
    }

    interface Row extends RowDataPacket {
      id: number;
    }
    const dup = await query<Row[]>("SELECT id FROM study_areas WHERE slug = ? LIMIT 1", [slug]);

    if (input.id) {
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Slug "${slug}" already exists.` };
      }
      await execute(
        `UPDATE study_areas
         SET slug = ?, label = ?, description = ?, icon_name = ?,
             image_url = ?, image_alt = ?, image_public_id = ?,
             display_order = ?, is_active = ?
         WHERE id = ?`,
        [slug, label, description, iconName, imageUrl, imageAlt, imagePublicId, displayOrder, isActive, input.id],
      );
    } else {
      if (dup.length > 0) return { ok: false, message: `Slug "${slug}" already exists.` };
      await execute(
        `INSERT INTO study_areas (slug, label, description, icon_name, image_url, image_alt, image_public_id, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [slug, label, description, iconName, imageUrl, imageAlt, imagePublicId, displayOrder, isActive],
      );
    }

    invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses", "/destinations"]);
    revalidatePath("/admin/courses");
    return { ok: true, message: `Study area "${label}" saved.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save study area.",
    };
  }
}

export async function deleteStudyAreaAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const areaId = parsePositiveInt(id);
    if (!areaId) return { ok: false, message: "Invalid study area ID." };

    try {
      await execute("DELETE FROM study_areas WHERE id = ?", [areaId]);
    } catch {
      return {
        ok: false,
        message: "Cannot delete this study area while courses reference it.",
      };
    }

    invalidatePublicCaches([CACHE_TAGS.courses], ["/", "/courses"]);
    revalidatePath("/admin/courses");
    return { ok: true, message: "Study area deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete study area.",
    };
  }
}
