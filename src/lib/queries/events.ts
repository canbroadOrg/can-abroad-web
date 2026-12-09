import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { EventItem, QueryResult } from "@/types";

interface EventRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  event_type: string;
  event_date: Date | string;
  end_date: Date | string | null;
  date_label: string | null;
  location: string;
  mode: string;
  destination_id: number | null;
  destination_name: string | null;
  description: string;
  image_url: string | null;
  image_alt: string | null;
  image_public_id: string | null;
  registration_url: string | null;
  is_featured: number;
  is_active: number;
  display_order: number;
}

function toIso(val: Date | string | null): string | null {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.toISOString();
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? String(val) : parsed.toISOString();
}

function formatDateLabel(val: Date | string, label: string | null): string {
  if (label && label.trim()) return label.trim();
  const d = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function mapEvent(row: EventRow): EventItem {
  const eventDateIso = toIso(row.event_date) ?? "";
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    eventType: row.event_type,
    date: formatDateLabel(row.event_date, row.date_label),
    eventDateIso,
    endDateIso: toIso(row.end_date),
    location: row.location,
    mode: row.mode,
    destinationId: row.destination_id ? Number(row.destination_id) : null,
    destinationName: row.destination_name,
    description: row.description,
    image: row.image_url
      ? {
          src: row.image_url,
          alt: row.image_alt || row.title,
          publicId: row.image_public_id ?? null,
        }
      : undefined,
    registrationUrl: row.registration_url,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order),
  };
}

async function fetchActiveEventsCached(): Promise<EventItem[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.events, CACHE_TAGS.destinations);

  const rows = await query<EventRow[]>(
    `SELECT e.id, e.slug, e.title, e.event_type, e.event_date, e.end_date, e.date_label,
            e.location, e.mode, e.destination_id, d.name AS destination_name,
            e.description, e.image_url, e.image_alt, e.image_public_id, e.registration_url,
            e.is_featured, e.is_active, e.display_order
     FROM events e
     LEFT JOIN destinations d ON d.id = e.destination_id
     WHERE e.is_active = 1
     ORDER BY e.is_featured DESC, e.event_date ASC, e.display_order ASC`,
  );

  return rows.map(mapEvent);
}

export async function getActiveEvents(): Promise<QueryResult<EventItem[]>> {
  try {
    const data = await fetchActiveEventsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/events] Failed to fetch active events:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getAllEventsForAdmin(): Promise<EventItem[]> {
  const rows = await query<EventRow[]>(
    `SELECT e.id, e.slug, e.title, e.event_type, e.event_date, e.end_date, e.date_label,
            e.location, e.mode, e.destination_id, d.name AS destination_name,
            e.description, e.image_url, e.image_alt, e.image_public_id, e.registration_url,
            e.is_featured, e.is_active, e.display_order
     FROM events e
     LEFT JOIN destinations d ON d.id = e.destination_id
     ORDER BY e.event_date DESC, e.display_order ASC, e.id DESC`,
  );
  return rows.map(mapEvent);
}

export async function getEventByIdForAdmin(id: number): Promise<EventItem | null> {
  const rows = await query<EventRow[]>(
    `SELECT e.id, e.slug, e.title, e.event_type, e.event_date, e.end_date, e.date_label,
            e.location, e.mode, e.destination_id, d.name AS destination_name,
            e.description, e.image_url, e.image_alt, e.image_public_id, e.registration_url,
            e.is_featured, e.is_active, e.display_order
     FROM events e
     LEFT JOIN destinations d ON d.id = e.destination_id
     WHERE e.id = ?
     LIMIT 1`,
    [id],
  );
  return rows.length > 0 ? mapEvent(rows[0]) : null;
}
