import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { AcceptedStudent, QueryResult } from "@/types";

interface AcceptedStudentRow extends RowDataPacket {
  id: number;
  slug: string;
  student_name: string;
  university_name: string;
  course_name: string;
  destination_label: string | null;
  photo_url: string;
  photo_alt: string;
  photo_public_id: string | null;
  photo_position: string;
  display_order: number;
  is_active: number;
}

function mapAcceptedStudent(row: AcceptedStudentRow): AcceptedStudent {
  return {
    id: Number(row.id),
    slug: row.slug,
    studentName: row.student_name,
    universityName: row.university_name,
    courseName: row.course_name,
    destinationLabel: row.destination_label,
    photo: {
      src: row.photo_url,
      alt: row.photo_alt,
      publicId: row.photo_public_id ?? null,
    },
    photoPosition: row.photo_position || "50% 20%",
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

async function fetchActiveAcceptedStudentsCached(): Promise<AcceptedStudent[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.acceptedStudents);

  const rows = await query<AcceptedStudentRow[]>(
    `SELECT id, slug, student_name, university_name, course_name, destination_label,
            photo_url, photo_alt, photo_public_id, photo_position, display_order, is_active
     FROM accepted_students
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );

  return rows.map(mapAcceptedStudent);
}

export async function getActiveAcceptedStudents(): Promise<QueryResult<AcceptedStudent[]>> {
  try {
    const data = await fetchActiveAcceptedStudentsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/accepted-students] Failed to fetch active accepted students:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getAllAcceptedStudentsForAdmin(): Promise<AcceptedStudent[]> {
  const rows = await query<AcceptedStudentRow[]>(
    `SELECT id, slug, student_name, university_name, course_name, destination_label,
            photo_url, photo_alt, photo_public_id, photo_position, display_order, is_active
     FROM accepted_students
     ORDER BY display_order ASC, id ASC`,
  );

  return rows.map(mapAcceptedStudent);
}

export async function getAcceptedStudentByIdForAdmin(
  id: number,
): Promise<AcceptedStudent | null> {
  const rows = await query<AcceptedStudentRow[]>(
    `SELECT id, slug, student_name, university_name, course_name, destination_label,
            photo_url, photo_alt, photo_public_id, photo_position, display_order, is_active
     FROM accepted_students
     WHERE id = ?
     LIMIT 1`,
    [id],
  );

  return rows.length > 0 ? mapAcceptedStudent(rows[0]) : null;
}
