import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { CourseItem, QueryResult, StudyArea, StudyLevel } from "@/types";

interface StudyLevelRow extends RowDataPacket {
  id: number;
  slug: string;
  name: string;
  short_code: string;
  description: string | null;
  display_order: number;
  is_active: number;
}

interface StudyAreaRow extends RowDataPacket {
  id: number;
  slug: string;
  label: string;
  description: string;
  icon_name: string;
  image_url: string | null;
  image_alt: string | null;
  image_public_id: string | null;
  display_order: number;
  is_active: number;
}

interface CourseRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  destination_id: number;
  destination_slug: string;
  destination_name: string;
  study_level_id: number;
  study_level_slug: string;
  study_level_name: string;
  study_area_id: number;
  study_area_slug: string;
  study_area_label: string;
  university_id: number | null;
  university_name: string | null;
  university_logo_url?: string | null;
  university_logo_alt?: string | null;
  duration: string | null;
  intake_months: string | null;
  tuition_note: string | null;
  description: string | null;
  image_url: string | null;
  image_alt: string | null;
  image_public_id: string | null;
  is_featured: number;
  is_active: number;
  display_order: number;
}

function mapLevel(row: StudyLevelRow): StudyLevel {
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    shortCode: row.short_code,
    description: row.description,
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

function mapArea(row: StudyAreaRow): StudyArea {
  return {
    id: Number(row.id),
    slug: row.slug,
    label: row.label,
    description: row.description,
    iconName: row.icon_name,
    imageUrl: row.image_url,
    imageAlt: row.image_alt,
    imagePublicId: row.image_public_id,
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

function mapCourse(row: CourseRow): CourseItem {
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    destinationId: Number(row.destination_id),
    destinationSlug: row.destination_slug,
    destinationName: row.destination_name,
    studyLevelId: Number(row.study_level_id),
    studyLevelSlug: row.study_level_slug,
    studyLevelName: row.study_level_name,
    studyAreaId: Number(row.study_area_id),
    studyAreaSlug: row.study_area_slug,
    studyAreaLabel: row.study_area_label,
    universityId: row.university_id ? Number(row.university_id) : null,
    universityName: row.university_name,
    universityLogo: row.university_logo_url
      ? {
          src: row.university_logo_url,
          alt: row.university_logo_alt || `${row.university_name ?? "University"} logo`,
        }
      : null,
    duration: row.duration,
    intakeMonths: row.intake_months,
    tuitionNote: row.tuition_note,
    description: row.description,
    imageUrl: row.image_url,
    imageAlt: row.image_alt,
    imagePublicId: row.image_public_id,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order),
  };
}

async function fetchActiveStudyLevelsCached(): Promise<StudyLevel[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.courses);

  const rows = await query<StudyLevelRow[]>(
    `SELECT id, slug, name, short_code, description, display_order, is_active
     FROM study_levels
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );
  return rows.map(mapLevel);
}

async function fetchActiveStudyAreasCached(): Promise<StudyArea[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.courses);

  const rows = await query<StudyAreaRow[]>(
    `SELECT id, slug, label, description, icon_name, image_url, image_alt, image_public_id, display_order, is_active
     FROM study_areas
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );
  return rows.map(mapArea);
}

async function fetchActiveCoursesCached(): Promise<CourseItem[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.courses, CACHE_TAGS.destinations, CACHE_TAGS.universities);

  const rows = await query<CourseRow[]>(
    `SELECT c.id, c.slug, c.title,
            c.destination_id, d.slug AS destination_slug, d.name AS destination_name,
            c.study_level_id, sl.slug AS study_level_slug, sl.name AS study_level_name,
            c.study_area_id, sa.slug AS study_area_slug, sa.label AS study_area_label,
            c.university_id, u.name AS university_name,
            u.logo_url AS university_logo_url, u.logo_alt AS university_logo_alt,
            c.duration, c.intake_months, c.tuition_note, c.description,
            c.image_url, c.image_alt, c.image_public_id,
            c.is_featured, c.is_active, c.display_order
     FROM courses c
     INNER JOIN destinations d ON d.id = c.destination_id
     INNER JOIN study_levels sl ON sl.id = c.study_level_id
     INNER JOIN study_areas sa ON sa.id = c.study_area_id
     LEFT JOIN partner_universities u ON u.id = c.university_id
     WHERE c.is_active = 1 AND d.is_active = 1 AND sl.is_active = 1 AND sa.is_active = 1
     ORDER BY c.is_featured DESC, c.display_order ASC, c.title ASC`,
  );
  return rows.map(mapCourse);
}

export async function getActiveStudyLevels(): Promise<QueryResult<StudyLevel[]>> {
  try {
    const data = await fetchActiveStudyLevelsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/courses] Failed to fetch study levels:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getActiveStudyAreas(): Promise<QueryResult<StudyArea[]>> {
  try {
    const data = await fetchActiveStudyAreasCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/courses] Failed to fetch study areas:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getActiveCourses(): Promise<QueryResult<CourseItem[]>> {
  try {
    const data = await fetchActiveCoursesCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/courses] Failed to fetch courses:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getAllStudyLevelsForAdmin(): Promise<StudyLevel[]> {
  const rows = await query<StudyLevelRow[]>(
    `SELECT id, slug, name, short_code, description, display_order, is_active
     FROM study_levels
     ORDER BY display_order ASC, id ASC`,
  );
  return rows.map(mapLevel);
}

export async function getAllStudyAreasForAdmin(): Promise<StudyArea[]> {
  const rows = await query<StudyAreaRow[]>(
    `SELECT id, slug, label, description, icon_name, image_url, image_alt, image_public_id, display_order, is_active
     FROM study_areas
     ORDER BY display_order ASC, id ASC`,
  );
  return rows.map(mapArea);
}

export async function getAllCoursesForAdmin(): Promise<CourseItem[]> {
  const rows = await query<CourseRow[]>(
    `SELECT c.id, c.slug, c.title,
            c.destination_id, d.slug AS destination_slug, d.name AS destination_name,
            c.study_level_id, sl.slug AS study_level_slug, sl.name AS study_level_name,
            c.study_area_id, sa.slug AS study_area_slug, sa.label AS study_area_label,
            c.university_id, u.name AS university_name,
            c.duration, c.intake_months, c.tuition_note, c.description,
            c.image_url, c.image_alt, c.image_public_id,
            c.is_featured, c.is_active, c.display_order
     FROM courses c
     INNER JOIN destinations d ON d.id = c.destination_id
     INNER JOIN study_levels sl ON sl.id = c.study_level_id
     INNER JOIN study_areas sa ON sa.id = c.study_area_id
     LEFT JOIN partner_universities u ON u.id = c.university_id
     ORDER BY c.display_order ASC, c.id DESC`,
  );
  return rows.map(mapCourse);
}

export async function getCourseByIdForAdmin(id: number): Promise<CourseItem | null> {
  const rows = await query<CourseRow[]>(
    `SELECT c.id, c.slug, c.title,
            c.destination_id, d.slug AS destination_slug, d.name AS destination_name,
            c.study_level_id, sl.slug AS study_level_slug, sl.name AS study_level_name,
            c.study_area_id, sa.slug AS study_area_slug, sa.label AS study_area_label,
            c.university_id, u.name AS university_name,
            c.duration, c.intake_months, c.tuition_note, c.description,
            c.image_url, c.image_alt, c.image_public_id,
            c.is_featured, c.is_active, c.display_order
     FROM courses c
     INNER JOIN destinations d ON d.id = c.destination_id
     INNER JOIN study_levels sl ON sl.id = c.study_level_id
     INNER JOIN study_areas sa ON sa.id = c.study_area_id
     LEFT JOIN partner_universities u ON u.id = c.university_id
     WHERE c.id = ?
     LIMIT 1`,
    [id],
  );
  return rows.length > 0 ? mapCourse(rows[0]) : null;
}
