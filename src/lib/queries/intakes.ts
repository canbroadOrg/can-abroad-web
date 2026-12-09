import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { IntakeInfo, QueryResult } from "@/types";

interface IntakeRow extends RowDataPacket {
  id: number;
  destination_id: number;
  destination_slug: string;
  destination_name: string;
  destination_image_url: string;
  destination_image_alt: string;
  destination_active: number;
  seasons: string;
  notes: string | null;
  disclaimer: string | null;
  is_featured: number;
  is_active: number;
  display_order: number;
}

function mapIntake(row: IntakeRow): IntakeInfo {
  return {
    id: Number(row.id),
    destinationId: Number(row.destination_id),
    destinationSlug: row.destination_slug,
    destinationName: row.destination_name,
    destinationImage: {
      src: row.destination_image_url,
      alt: row.destination_image_alt,
    },
    seasons: row.seasons,
    notes: row.notes,
    disclaimer: row.disclaimer,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order),
  };
}

async function fetchActiveIntakesCached(): Promise<IntakeInfo[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.intakes, CACHE_TAGS.destinations);

  const rows = await query<IntakeRow[]>(
    `SELECT i.id, i.destination_id, d.slug AS destination_slug, d.name AS destination_name,
            d.image_url AS destination_image_url, d.image_alt AS destination_image_alt,
            d.is_active AS destination_active,
            i.seasons, i.notes, i.disclaimer, i.is_featured, i.is_active, i.display_order
     FROM intakes i
     INNER JOIN destinations d ON d.id = i.destination_id
     WHERE i.is_active = 1 AND d.is_active = 1
     ORDER BY i.display_order ASC, i.id ASC`,
  );

  return rows.map(mapIntake);
}

export async function getActiveIntakes(): Promise<QueryResult<IntakeInfo[]>> {
  try {
    const data = await fetchActiveIntakesCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/intakes] Failed to fetch active intakes:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getFeaturedIntakes(): Promise<QueryResult<IntakeInfo[]>> {
  const res = await getActiveIntakes();
  if (!res.dbAvailable) return res;
  const featured = res.data.filter((i) => i.isFeatured);
  return {
    data: featured.length > 0 ? featured : res.data.slice(0, 3),
    dbAvailable: true,
  };
}

export async function getIntakeByDestinationSlug(
  slug: string,
): Promise<QueryResult<IntakeInfo | null>> {
  const res = await getActiveIntakes();
  if (!res.dbAvailable) return { data: null, dbAvailable: false };
  return {
    data: res.data.find((i) => i.destinationSlug === slug) ?? null,
    dbAvailable: true,
  };
}

export async function getAllIntakesForAdmin(): Promise<IntakeInfo[]> {
  const rows = await query<IntakeRow[]>(
    `SELECT i.id, i.destination_id, d.slug AS destination_slug, d.name AS destination_name,
            d.image_url AS destination_image_url, d.image_alt AS destination_image_alt,
            d.is_active AS destination_active,
            i.seasons, i.notes, i.disclaimer, i.is_featured, i.is_active, i.display_order
     FROM intakes i
     INNER JOIN destinations d ON d.id = i.destination_id
     ORDER BY i.display_order ASC, i.id ASC`,
  );
  return rows.map(mapIntake);
}

export async function getIntakeByDestinationIdForAdmin(
  destinationId: number,
): Promise<IntakeInfo | null> {
  const rows = await query<IntakeRow[]>(
    `SELECT i.id, i.destination_id, d.slug AS destination_slug, d.name AS destination_name,
            d.image_url AS destination_image_url, d.image_alt AS destination_image_alt,
            d.is_active AS destination_active,
            i.seasons, i.notes, i.disclaimer, i.is_featured, i.is_active, i.display_order
     FROM intakes i
     INNER JOIN destinations d ON d.id = i.destination_id
     WHERE i.destination_id = ?
     LIMIT 1`,
    [destinationId],
  );
  return rows.length > 0 ? mapIntake(rows[0]) : null;
}
