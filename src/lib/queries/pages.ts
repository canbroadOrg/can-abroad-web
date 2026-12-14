import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS, pageMetaTag, pageSectionTag } from "@/lib/cache-tags";
import { resolveSiteUrl } from "@/config/site";
import { buildMetadata } from "@/lib/metadata";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import type { PageMetadataRecord, PageSectionRecord, QueryResult } from "@/types";

interface PageMetaRow extends RowDataPacket {
  id: number;
  route_path: string;
  page_key: string;
  page_label: string;
  seo_title: string;
  seo_description: string;
  og_image_url: string | null;
  og_image_alt: string | null;
  og_image_public_id: string | null;
  no_index: number;
}

interface PageSectionRow extends RowDataPacket {
  id: number;
  page_key: string;
  section_key: string;
  section_label: string;
  eyebrow: string | null;
  heading_before: string | null;
  heading_highlight: string | null;
  heading_after: string | null;
  heading_full: string | null;
  subtitle: string | null;
  body: string | null;
  body_secondary: string | null;
  cta_primary_label: string | null;
  cta_primary_href: string | null;
  cta_secondary_label: string | null;
  cta_secondary_href: string | null;
  image_url: string | null;
  image_alt: string | null;
  image_public_id: string | null;
  extra_json: string | null;
  is_active: number;
  display_order: number;
}

function mapMeta(row: PageMetaRow): PageMetadataRecord {
  return {
    id: Number(row.id),
    routePath: row.route_path,
    pageKey: row.page_key,
    pageLabel: row.page_label,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    ogImageUrl: row.og_image_url,
    ogImageAlt: row.og_image_alt,
    ogImagePublicId: row.og_image_public_id ?? null,
    noIndex: Boolean(row.no_index),
  };
}

function parseExtraJson(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function mapSection(row: PageSectionRow): PageSectionRecord {
  return {
    id: Number(row.id),
    pageKey: row.page_key,
    sectionKey: row.section_key,
    sectionLabel: row.section_label,
    eyebrow: row.eyebrow,
    headingBefore: row.heading_before,
    headingHighlight: row.heading_highlight,
    headingAfter: row.heading_after,
    headingFull: row.heading_full,
    subtitle: row.subtitle,
    body: row.body,
    bodySecondary: row.body_secondary,
    ctaPrimaryLabel: row.cta_primary_label,
    ctaPrimaryHref: row.cta_primary_href,
    ctaSecondaryLabel: row.cta_secondary_label,
    ctaSecondaryHref: row.cta_secondary_href,
    imageUrl: row.image_url,
    imageAlt: row.image_alt,
    imagePublicId: row.image_public_id ?? null,
    extraJson: parseExtraJson(row.extra_json),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order),
  };
}

async function fetchPageMetadataCached(routePath: string): Promise<PageMetadataRecord | null> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.metadata, pageMetaTag(routePath));

  const rows = await query<PageMetaRow[]>(
    `SELECT id, route_path, page_key, page_label, seo_title, seo_description, og_image_url, og_image_alt, og_image_public_id, no_index
     FROM page_metadata
     WHERE route_path = ?
     LIMIT 1`,
    [routePath],
  );
  return rows.length > 0 ? mapMeta(rows[0]) : null;
}

export async function getPageMetadataByRoute(
  routePath: string,
): Promise<QueryResult<PageMetadataRecord | null>> {
  try {
    const data = await fetchPageMetadataCached(routePath);
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      `[queries/pages] Failed to fetch metadata for ${routePath}:`,
      err instanceof Error ? err.message : String(err),
    );
    return { data: null, dbAvailable: false };
  }
}

export async function buildRouteMetadataFromDb(routePath: string): Promise<Metadata> {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return {
      title: "Service Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }

  const [{ data, dbAvailable }, settingsRes] = await Promise.all([
    getPageMetadataByRoute(routePath),
    getPublicSiteSettings(),
  ]);

  if (!dbAvailable || !settingsRes.dbAvailable) {
    return {
      title: "Service Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }

  const siteUrl = settingsRes.data?.siteUrl || undefined;

  if (!data) {
    const canonicalUrl = new URL(routePath, resolveSiteUrl(siteUrl)).toString();
    return {
      alternates: { canonical: canonicalUrl },
    };
  }

  const siteName = settingsRes.data?.companyName || undefined;
  const locale = settingsRes.data?.locale || undefined;

  return buildMetadata({
    title: data.seoTitle,
    description: data.seoDescription,
    path: data.routePath,
    image: data.ogImageUrl ?? undefined,
    imageAlt: data.ogImageAlt ?? undefined,
    noIndex: data.noIndex,
    siteName,
    locale,
    siteUrl,
  });
}

async function fetchPageSectionsCached(pageKey: string): Promise<PageSectionRecord[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.pages, pageSectionTag(pageKey));

  const rows = await query<PageSectionRow[]>(
    `SELECT id, page_key, section_key, section_label, eyebrow, heading_before, heading_highlight,
            heading_after, heading_full, subtitle, body, body_secondary,
            cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href,
            image_url, image_alt, image_public_id, extra_json, is_active, display_order
     FROM page_sections
     WHERE page_key = ? AND is_active = 1
     ORDER BY display_order ASC, id ASC`,
    [pageKey],
  );
  return rows.map(mapSection);
}

export async function getActivePageSections(
  pageKey: string,
): Promise<QueryResult<{ list: PageSectionRecord[]; map: Record<string, PageSectionRecord> }>> {
  try {
    const list = await fetchPageSectionsCached(pageKey);
    const map: Record<string, PageSectionRecord> = {};
    for (const s of list) {
      map[s.sectionKey] = s;
    }
    return { data: { list, map }, dbAvailable: true };
  } catch (err) {
    console.error(
      `[queries/pages] Failed to fetch sections for ${pageKey}:`,
      err instanceof Error ? err.message : String(err),
    );
    return { data: { list: [], map: {} }, dbAvailable: false };
  }
}

export async function getAllPageMetadataForAdmin(): Promise<PageMetadataRecord[]> {
  const rows = await query<PageMetaRow[]>(
    `SELECT id, route_path, page_key, page_label, seo_title, seo_description, og_image_url, og_image_alt, og_image_public_id, no_index
     FROM page_metadata
     ORDER BY id ASC`,
  );
  return rows.map(mapMeta);
}

export async function getPageSectionsForAdmin(pageKey: string): Promise<PageSectionRecord[]> {
  const rows = await query<PageSectionRow[]>(
    `SELECT id, page_key, section_key, section_label, eyebrow, heading_before, heading_highlight,
            heading_after, heading_full, subtitle, body, body_secondary,
            cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href,
            image_url, image_alt, image_public_id, extra_json, is_active, display_order
     FROM page_sections
     WHERE page_key = ?
     ORDER BY display_order ASC, id ASC`,
    [pageKey],
  );
  return rows.map(mapSection);
}

export async function getPageSectionByIdForAdmin(id: number): Promise<PageSectionRecord | null> {
  const rows = await query<PageSectionRow[]>(
    `SELECT id, page_key, section_key, section_label, eyebrow, heading_before, heading_highlight,
            heading_after, heading_full, subtitle, body, body_secondary,
            cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href,
            image_url, image_alt, image_public_id, extra_json, is_active, display_order
     FROM page_sections
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows.length > 0 ? mapSection(rows[0]) : null;
}

export interface StaticSitemapRoute {
  routePath: string;
  updatedAt: Date | null;
}

async function fetchIndexablePageRoutesCached(): Promise<StaticSitemapRoute[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.metadata);

  interface SitemapPageRow extends RowDataPacket {
    route_path: string;
    updated_at: Date | string | null;
  }

  const rows = await query<SitemapPageRow[]>(
    `SELECT route_path, updated_at
     FROM page_metadata
     WHERE no_index = 0
     ORDER BY id ASC`,
  );

  return rows.map((row) => ({
    routePath: row.route_path,
    updatedAt: row.updated_at ? new Date(row.updated_at) : null,
  }));
}

export async function getIndexablePageRoutesForSitemap(): Promise<
  QueryResult<StaticSitemapRoute[]>
> {
  try {
    const data = await fetchIndexablePageRoutesCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/pages] Failed to fetch sitemap routes:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}
