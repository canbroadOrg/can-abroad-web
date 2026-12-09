import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { OfficeLocation, QueryResult } from "@/types";

interface OfficeRow extends RowDataPacket {
  id: number;
  slug: string;
  name: string;
  office_title: string;
  badge_label: string;
  area_label: string;
  address_line_1: string;
  address_line_2: string | null;
  address_line_3: string | null;
  locality: string;
  region: string;
  postal_code: string;
  country_code: string;
  phone_primary: string | null;
  phone_secondary: string | null;
  email: string | null;
  image_url: string;
  image_alt: string;
  image_public_id: string | null;
  maps_search_url: string;
  maps_embed_url: string | null;
  is_primary: number;
  is_active: number;
  display_order: number;
}

function mapOffice(row: OfficeRow): OfficeLocation {
  const addressLines = [row.address_line_1, row.address_line_2, row.address_line_3].filter(
    (line): line is string => Boolean(line && line.trim()),
  );

  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    officeTitle: row.office_title,
    badgeLabel: row.badge_label,
    areaLabel: row.area_label,
    addressLines,
    addressLine1: row.address_line_1,
    addressLine2: row.address_line_2,
    addressLine3: row.address_line_3,
    locality: row.locality,
    region: row.region,
    postalCode: row.postal_code,
    countryCode: row.country_code,
    phonePrimary: row.phone_primary,
    phoneSecondary: row.phone_secondary,
    email: row.email,
    image: {
      src: row.image_url,
      alt: row.image_alt,
      publicId: row.image_public_id ?? null,
    },
    mapsSearchUrl: row.maps_search_url,
    mapsEmbedUrl: row.maps_embed_url,
    isPrimary: Boolean(row.is_primary),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order),
  };
}

async function fetchActiveOfficesCached(): Promise<OfficeLocation[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.offices);

  const rows = await query<OfficeRow[]>(
    `SELECT id, slug, name, office_title, badge_label, area_label,
            address_line_1, address_line_2, address_line_3,
            locality, region, postal_code, country_code,
            phone_primary, phone_secondary, email,
            image_url, image_alt, image_public_id, maps_search_url, maps_embed_url,
            is_primary, is_active, display_order
     FROM office_locations
     WHERE is_active = 1
     ORDER BY is_primary DESC, display_order ASC, id ASC`,
  );

  return rows.map(mapOffice);
}

export async function getActiveOffices(): Promise<QueryResult<OfficeLocation[]>> {
  try {
    const data = await fetchActiveOfficesCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/offices] Failed to fetch active offices:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getPrimaryOffice(): Promise<QueryResult<OfficeLocation | null>> {
  const res = await getActiveOffices();
  if (!res.dbAvailable) {
    return { data: null, dbAvailable: false };
  }
  const primary = res.data.find((o) => o.isPrimary) ?? res.data[0] ?? null;
  return { data: primary, dbAvailable: true };
}

export async function getAllOfficesForAdmin(): Promise<OfficeLocation[]> {
  const rows = await query<OfficeRow[]>(
    `SELECT id, slug, name, office_title, badge_label, area_label,
            address_line_1, address_line_2, address_line_3,
            locality, region, postal_code, country_code,
            phone_primary, phone_secondary, email,
            image_url, image_alt, image_public_id, maps_search_url, maps_embed_url,
            is_primary, is_active, display_order
     FROM office_locations
     ORDER BY is_primary DESC, display_order ASC, id ASC`,
  );
  return rows.map(mapOffice);
}
