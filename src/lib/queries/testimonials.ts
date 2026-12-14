import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { QueryResult, Testimonial } from "@/types";

interface TestimonialRow extends RowDataPacket {
  id: number;
  slug: string;
  student_name: string;
  quote: string;
  destination_label: string | null;
  university_label: string | null;
  course_name: string | null;
  photo_url: string;
  photo_alt: string;
  photo_public_id: string | null;
  photo_position: string;
  is_active: number;
  display_order: number;
}

function mapTestimonial(row: TestimonialRow): Testimonial {
  return {
    id: row.slug,
    dbId: Number(row.id),
    name: row.student_name,
    quote: row.quote,
    destinationLabel: row.destination_label,
    universityLabel: row.university_label,
    courseName: row.course_name ?? null,
    photo: {
      src: row.photo_url,
      alt: row.photo_alt,
      publicId: row.photo_public_id ?? null,
    },
    photoPosition: row.photo_position || "50% 25%",
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

async function fetchActiveTestimonialsCached(): Promise<Testimonial[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.testimonials);

  const rows = await query<TestimonialRow[]>(
    `SELECT id, slug, student_name, quote, destination_label, university_label, course_name,
            photo_url, photo_alt, photo_public_id, photo_position, is_active, display_order
     FROM testimonials
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );

  return rows.map(mapTestimonial);
}

export async function getActiveTestimonials(): Promise<QueryResult<Testimonial[]>> {
  try {
    const data = await fetchActiveTestimonialsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/testimonials] Failed to fetch active testimonials:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getAllTestimonialsForAdmin(): Promise<Testimonial[]> {
  const rows = await query<TestimonialRow[]>(
    `SELECT id, slug, student_name, quote, destination_label, university_label, course_name,
            photo_url, photo_alt, photo_public_id, photo_position, is_active, display_order
     FROM testimonials
     ORDER BY display_order ASC, id ASC`,
  );
  return rows.map(mapTestimonial);
}

export async function getTestimonialByIdForAdmin(id: number): Promise<Testimonial | null> {
  const rows = await query<TestimonialRow[]>(
    `SELECT id, slug, student_name, quote, destination_label, university_label, course_name,
            photo_url, photo_alt, photo_public_id, photo_position, is_active, display_order
     FROM testimonials
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows.length > 0 ? mapTestimonial(rows[0]) : null;
}
