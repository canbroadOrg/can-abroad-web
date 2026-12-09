import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { PartnerUniversity, QueryResult } from "@/types";

interface UniversityRow extends RowDataPacket {
  id: number;
  slug: string;
  name: string;
  destination_id: number;
  destination_name: string;
  destination_slug: string;
  city: string | null;
  website_url: string | null;
  logo_url: string | null;
  logo_alt: string | null;
  logo_public_id: string | null;
  description: string | null;
  is_featured: number;
  is_active: number;
  display_order: number;
}

function mapUniversity(row: UniversityRow): PartnerUniversity {
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    country: row.destination_name,
    destinationId: Number(row.destination_id),
    destinationSlug: row.destination_slug,
    city: row.city,
    websiteUrl: row.website_url,
    logo: row.logo_url
      ? {
          src: row.logo_url,
          alt: row.logo_alt || `${row.name} logo`,
          publicId: row.logo_public_id ?? null,
        }
      : undefined,
    description: row.description,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order),
  };
}

async function fetchActiveUniversitiesCached(): Promise<PartnerUniversity[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.universities, CACHE_TAGS.destinations);

  const rows = await query<UniversityRow[]>(
    `SELECT u.id, u.slug, u.name, u.destination_id, d.name AS destination_name, d.slug AS destination_slug,
            u.city, u.website_url, u.logo_url, u.logo_alt, u.logo_public_id, u.description,
            u.is_featured, u.is_active, u.display_order
     FROM partner_universities u
     INNER JOIN destinations d ON d.id = u.destination_id
     WHERE u.is_active = 1 AND d.is_active = 1
     ORDER BY u.is_featured DESC, u.display_order ASC, u.name ASC`,
  );

  return rows.map(mapUniversity);
}

export async function getActivePartnerUniversities(): Promise<QueryResult<PartnerUniversity[]>> {
  try {
    const data = await fetchActiveUniversitiesCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/universities] Failed to fetch partner universities:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getAllPartnerUniversitiesForAdmin(): Promise<PartnerUniversity[]> {
  const rows = await query<UniversityRow[]>(
    `SELECT u.id, u.slug, u.name, u.destination_id, d.name AS destination_name, d.slug AS destination_slug,
            u.city, u.website_url, u.logo_url, u.logo_alt, u.logo_public_id, u.description,
            u.is_featured, u.is_active, u.display_order
     FROM partner_universities u
     INNER JOIN destinations d ON d.id = u.destination_id
     ORDER BY u.display_order ASC, u.id DESC`,
  );
  return rows.map(mapUniversity);
}

export async function getPartnerUniversityByIdForAdmin(
  id: number,
): Promise<PartnerUniversity | null> {
  const rows = await query<UniversityRow[]>(
    `SELECT u.id, u.slug, u.name, u.destination_id, d.name AS destination_name, d.slug AS destination_slug,
            u.city, u.website_url, u.logo_url, u.logo_alt, u.logo_public_id, u.description,
            u.is_featured, u.is_active, u.display_order
     FROM partner_universities u
     INNER JOIN destinations d ON d.id = u.destination_id
     WHERE u.id = ?
     LIMIT 1`,
    [id],
  );
  return rows.length > 0 ? mapUniversity(rows[0]) : null;
}
