import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS, serviceTag } from "@/lib/cache-tags";
import type { QueryResult, Service, ServiceHighlight } from "@/types";

interface ServiceRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  short_title: string;
  description: string;
  image_url: string;
  image_alt: string;
  image_public_id: string | null;
  seo_title: string | null;
  seo_description: string | null;
  display_order: number;
  is_active: number;
}

interface ServiceHighlightRow extends RowDataPacket {
  id: number;
  service_id: number;
  highlight_text: string;
  display_order: number;
}

function mapService(row: ServiceRow, highlights: ServiceHighlight[] = []): Service {
  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    shortTitle: row.short_title,
    description: row.description,
    image: {
      src: row.image_url,
      alt: row.image_alt,
      publicId: row.image_public_id ?? null,
    },
    highlights,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

async function fetchActiveServicesCached(): Promise<Service[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.services);

  const rows = await query<ServiceRow[]>(
    `SELECT id, slug, title, short_title, description, image_url, image_alt, image_public_id,
            seo_title, seo_description, display_order, is_active
     FROM services
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );

  return rows.map((r) => mapService(r));
}

async function fetchServiceBySlugCached(slug: string): Promise<Service | null> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.services, serviceTag(slug));

  const rows = await query<ServiceRow[]>(
    `SELECT id, slug, title, short_title, description, image_url, image_alt, image_public_id,
            seo_title, seo_description, display_order, is_active
     FROM services
     WHERE slug = ? AND is_active = 1
     LIMIT 1`,
    [slug],
  );
  if (rows.length === 0) return null;
  const svcRow = rows[0];

  const hlRows = await query<ServiceHighlightRow[]>(
    `SELECT id, service_id, highlight_text, display_order
     FROM service_highlights
     WHERE service_id = ?
     ORDER BY display_order ASC, id ASC`,
    [svcRow.id],
  );

  const highlights: ServiceHighlight[] = hlRows.map((h) => ({
    id: Number(h.id),
    text: h.highlight_text,
    displayOrder: Number(h.display_order),
  }));

  return mapService(svcRow, highlights);
}

export async function getActiveServices(): Promise<QueryResult<Service[]>> {
  try {
    const data = await fetchActiveServicesCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/services] Failed to fetch active services:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getServiceBySlug(slug: string): Promise<QueryResult<Service | null>> {
  try {
    const data = await fetchServiceBySlugCached(slug);
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      `[queries/services] Failed to fetch service "${slug}":`,
      err instanceof Error ? err.message : String(err),
    );
    return { data: null, dbAvailable: false };
  }
}

export async function getActiveServiceSlugs(): Promise<string[]> {
  const { data } = await getActiveServices();
  return data.map((s) => s.slug);
}

export async function getAllServicesForAdmin(): Promise<Service[]> {
  const rows = await query<ServiceRow[]>(
    `SELECT id, slug, title, short_title, description, image_url, image_alt, image_public_id,
            seo_title, seo_description, display_order, is_active
     FROM services
     ORDER BY display_order ASC, id ASC`,
  );

  const hlRows = await query<ServiceHighlightRow[]>(
    `SELECT id, service_id, highlight_text, display_order
     FROM service_highlights
     ORDER BY service_id ASC, display_order ASC, id ASC`,
  );

  const byServiceId = new Map<number, ServiceHighlight[]>();
  for (const h of hlRows) {
    const svcId = Number(h.service_id);
    const list = byServiceId.get(svcId) ?? [];
    list.push({
      id: Number(h.id),
      text: h.highlight_text,
      displayOrder: Number(h.display_order),
    });
    byServiceId.set(svcId, list);
  }

  return rows.map((r) => mapService(r, byServiceId.get(Number(r.id)) ?? []));
}

export async function getServiceByIdForAdmin(id: number): Promise<Service | null> {
  const rows = await query<ServiceRow[]>(
    `SELECT id, slug, title, short_title, description, image_url, image_alt, image_public_id,
            seo_title, seo_description, display_order, is_active
     FROM services
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  if (rows.length === 0) return null;

  const hlRows = await query<ServiceHighlightRow[]>(
    `SELECT id, service_id, highlight_text, display_order
     FROM service_highlights
     WHERE service_id = ?
     ORDER BY display_order ASC, id ASC`,
    [id],
  );

  const highlights: ServiceHighlight[] = hlRows.map((h) => ({
    id: Number(h.id),
    text: h.highlight_text,
    displayOrder: Number(h.display_order),
  }));

  return mapService(rows[0], highlights);
}

export interface ServiceSitemapEntry {
  slug: string;
  updatedAt: Date | null;
}

async function fetchServiceSitemapCached(): Promise<ServiceSitemapEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.services);

  interface SitemapRow extends RowDataPacket {
    slug: string;
    updated_at: Date | string | null;
  }

  const rows = await query<SitemapRow[]>(
    `SELECT slug, updated_at
     FROM services
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );
  return rows.map((r) => ({
    slug: r.slug,
    updatedAt: r.updated_at ? new Date(r.updated_at) : null,
  }));
}

export async function getServiceSitemapEntries(): Promise<QueryResult<ServiceSitemapEntry[]>> {
  try {
    const data = await fetchServiceSitemapCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/services] Failed to fetch sitemap entries:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}
