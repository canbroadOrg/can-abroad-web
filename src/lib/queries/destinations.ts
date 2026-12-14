import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS, destinationTag } from "@/lib/cache-tags";
import type { Destination, DestinationSection, QueryResult } from "@/types";

interface DestinationRow extends RowDataPacket {
  id: number;
  slug: string;
  name: string;
  cta_label: string;
  summary: string;
  image_url: string;
  image_alt: string;
  image_public_id: string | null;
  capital: string;
  language: string;
  currency: string;
  article_title: string;
  seo_title: string | null;
  seo_description: string | null;
  display_order: number;
  is_active: number;
}

interface DestinationSectionRow extends RowDataPacket {
  id: number;
  destination_id: number;
  heading: string;
  body: string;
  display_order: number;
}

function mapDestination(
  row: DestinationRow,
  sections: DestinationSection[] = [],
): Destination {
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    ctaLabel: row.cta_label,
    image: {
      src: row.image_url,
      alt: row.image_alt,
      publicId: row.image_public_id ?? null,
    },
    summary: row.summary,
    facts: {
      capital: row.capital,
      language: row.language,
      currency: row.currency,
    },
    article: {
      title: row.article_title,
      sections,
    },
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

async function fetchActiveDestinationsCached(): Promise<Destination[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.destinations);

  const rows = await query<DestinationRow[]>(
    `SELECT id, slug, name, cta_label, summary, image_url, image_alt, image_public_id, capital, language, currency,
            article_title, seo_title, seo_description, display_order, is_active
     FROM destinations
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );

  return rows.map((r) => mapDestination(r));
}

async function fetchDestinationBySlugCached(slug: string): Promise<Destination | null> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.destinations, destinationTag(slug));

  const rows = await query<DestinationRow[]>(
    `SELECT id, slug, name, cta_label, summary, image_url, image_alt, image_public_id, capital, language, currency,
            article_title, seo_title, seo_description, display_order, is_active
     FROM destinations
     WHERE slug = ? AND is_active = 1
     LIMIT 1`,
    [slug],
  );

  if (rows.length === 0) return null;
  const destRow = rows[0];

  const sectionRows = await query<DestinationSectionRow[]>(
    `SELECT id, destination_id, heading, body, display_order
     FROM destination_sections
     WHERE destination_id = ?
     ORDER BY display_order ASC, id ASC`,
    [destRow.id],
  );

  const sections: DestinationSection[] = sectionRows.map((s) => ({
    id: Number(s.id),
    heading: s.heading,
    body: s.body,
    displayOrder: Number(s.display_order),
  }));

  return mapDestination(destRow, sections);
}

export async function getActiveDestinations(): Promise<QueryResult<Destination[]>> {
  try {
    const data = await fetchActiveDestinationsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/destinations] Failed to fetch active destinations:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getDestinationBySlug(
  slug: string,
): Promise<QueryResult<Destination | null>> {
  try {
    const data = await fetchDestinationBySlugCached(slug);
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      `[queries/destinations] Failed to fetch destination "${slug}":`,
      err instanceof Error ? err.message : String(err),
    );
    return { data: null, dbAvailable: false };
  }
}

export async function getActiveDestinationSlugs(): Promise<string[]> {
  const { data } = await getActiveDestinations();
  return data.map((d) => d.slug);
}

export interface AdminDestinationSummary extends Destination {
  sectionCount: number;
}

export async function getAllDestinationsForAdmin(): Promise<AdminDestinationSummary[]> {
  interface AdminDestRow extends DestinationRow {
    section_count: number;
  }

  const rows = await query<AdminDestRow[]>(
    `SELECT d.id, d.slug, d.name, d.cta_label, d.summary, d.image_url, d.image_alt, d.image_public_id,
            d.capital, d.language, d.currency, d.article_title, d.seo_title, d.seo_description,
            d.display_order, d.is_active, COUNT(ds.id) AS section_count
     FROM destinations d
     LEFT JOIN destination_sections ds ON ds.destination_id = d.id
     GROUP BY d.id
     ORDER BY d.display_order ASC, d.id ASC`,
  );

  return rows.map((r) => ({
    ...mapDestination(r),
    sectionCount: Number(r.section_count ?? 0),
  }));
}

export async function getDestinationByIdForAdmin(id: number): Promise<Destination | null> {
  const rows = await query<DestinationRow[]>(
    `SELECT id, slug, name, cta_label, summary, image_url, image_alt, image_public_id, capital, language, currency,
            article_title, seo_title, seo_description, display_order, is_active
     FROM destinations
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  if (rows.length === 0) return null;

  const sectionRows = await query<DestinationSectionRow[]>(
    `SELECT id, destination_id, heading, body, display_order
     FROM destination_sections
     WHERE destination_id = ?
     ORDER BY display_order ASC, id ASC`,
    [id],
  );

  const sections: DestinationSection[] = sectionRows.map((s) => ({
    id: Number(s.id),
    heading: s.heading,
    body: s.body,
    displayOrder: Number(s.display_order),
  }));

  return mapDestination(rows[0], sections);
}

export interface SlugSitemapEntry {
  slug: string;
  updatedAt: Date | null;
}

async function fetchDestinationSitemapCached(): Promise<SlugSitemapEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.destinations);

  interface SitemapRow extends RowDataPacket {
    slug: string;
    updated_at: Date | string | null;
  }

  const rows = await query<SitemapRow[]>(
    `SELECT slug, updated_at
     FROM destinations
     WHERE is_active = 1
     ORDER BY display_order ASC, id ASC`,
  );
  return rows.map((r) => ({
    slug: r.slug,
    updatedAt: r.updated_at ? new Date(r.updated_at) : null,
  }));
}

export async function getDestinationSitemapEntries(): Promise<QueryResult<SlugSitemapEntry[]>> {
  try {
    const data = await fetchDestinationSitemapCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/destinations] Failed to fetch sitemap entries:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}
