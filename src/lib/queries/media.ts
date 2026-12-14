import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { execute, query } from "@/lib/db";
import type { CloudinaryResourceMetadata } from "@/lib/cloudinary";
import {
  extractCategoryFromFolder,
  isValidMediaCategory,
  type MediaCategory,
} from "@/lib/media-constants";

export interface MediaUsageReference {
  entityType: string;
  entityId: number;
  label: string;
  editHref: string;
}

export interface MediaAssetRecord {
  id: number;
  cloudinaryPublicId: string;
  secureUrl: string;
  originalFilename: string;
  resourceType: string;
  format: string;
  width: number | null;
  height: number | null;
  bytes: number;
  folder: string;
  category: MediaCategory;
  altText: string | null;
  uploadedByAdminId: number | null;
  createdAt: string;
  updatedAt: string;
  usageCount: number;
  references: MediaUsageReference[];
}

interface MediaAssetRow extends RowDataPacket {
  id: number;
  cloudinary_public_id: string;
  secure_url: string;
  original_filename: string;
  resource_type: string;
  format: string;
  width: number | null;
  height: number | null;
  bytes: number;
  folder: string;
  category: string;
  alt_text: string | null;
  uploaded_by_admin_id: number | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function toIso(val: Date | string): string {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? "" : val.toISOString();
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? String(val) : parsed.toISOString();
}

function escapeLikeBang(input: string): string {
  return input.replace(/!/g, "!!").replace(/%/g, "!%").replace(/_/g, "!_");
}

function mapMediaRow(
  row: MediaAssetRow,
  references: MediaUsageReference[] = [],
): MediaAssetRecord {
  const category = isValidMediaCategory(row.category)
    ? row.category
    : extractCategoryFromFolder(row.folder);

  return {
    id: Number(row.id),
    cloudinaryPublicId: row.cloudinary_public_id,
    secureUrl: row.secure_url,
    originalFilename: row.original_filename,
    resourceType: row.resource_type,
    format: row.format,
    width: row.width !== null ? Number(row.width) : null,
    height: row.height !== null ? Number(row.height) : null,
    bytes: Number(row.bytes ?? 0),
    folder: row.folder,
    category,
    altText: row.alt_text,
    uploadedByAdminId: row.uploaded_by_admin_id !== null ? Number(row.uploaded_by_admin_id) : null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    usageCount: references.length,
    references,
  };
}

export async function upsertMediaAsset(input: {
  cloudinaryPublicId: string;
  secureUrl: string;
  originalFilename: string;
  resourceType?: string;
  format: string;
  width: number | null;
  height: number | null;
  bytes: number;
  folder: string;
  category: MediaCategory;
  altText?: string | null;
  uploadedByAdminId?: number | null;
}): Promise<MediaAssetRecord> {
  await execute(
    `INSERT INTO media_assets
       (cloudinary_public_id, secure_url, original_filename, resource_type, format,
        width, height, bytes, folder, category, alt_text, uploaded_by_admin_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       secure_url = VALUES(secure_url),
       original_filename = VALUES(original_filename),
       resource_type = VALUES(resource_type),
       format = VALUES(format),
       width = VALUES(width),
       height = VALUES(height),
       bytes = VALUES(bytes),
       folder = VALUES(folder),
       category = VALUES(category),
       alt_text = COALESCE(VALUES(alt_text), alt_text)`,
    [
      input.cloudinaryPublicId,
      input.secureUrl,
      input.originalFilename,
      input.resourceType || "image",
      input.format.toLowerCase(),
      input.width,
      input.height,
      Math.max(0, Math.trunc(input.bytes)),
      input.folder,
      input.category,
      input.altText?.trim() || null,
      input.uploadedByAdminId ?? null,
    ],
  );

  const rows = await query<MediaAssetRow[]>(
    `SELECT id, cloudinary_public_id, secure_url, original_filename, resource_type, format,
            width, height, bytes, folder, category, alt_text, uploaded_by_admin_id,
            created_at, updated_at
     FROM media_assets
     WHERE cloudinary_public_id = ?
     LIMIT 1`,
    [input.cloudinaryPublicId],
  );
  if (rows.length === 0) {
    throw new Error("Failed to read saved media asset record.");
  }
  return mapMediaRow(rows[0], []);
}

export async function syncCloudinaryResourcesToDb(
  resources: CloudinaryResourceMetadata[],
  adminId?: number | null,
): Promise<number> {
  if (resources.length === 0) return 0;

  // Batch multi-row upserts to avoid hundreds of serial round-trips to TiDB Cloud.
  const CHUNK_SIZE = 50;
  let synced = 0;

  for (let i = 0; i < resources.length; i += CHUNK_SIZE) {
    const batch = resources.slice(i, i + CHUNK_SIZE);
    const placeholders = batch.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
    const params: (string | number | null)[] = [];
    for (const res of batch) {
      params.push(
        res.publicId,
        res.secureUrl,
        res.originalFilename,
        res.resourceType,
        res.format,
        res.width,
        res.height,
        res.bytes,
        res.folder,
        res.category,
        adminId ?? null,
      );
    }

    await execute(
      `INSERT INTO media_assets
         (cloudinary_public_id, secure_url, original_filename, resource_type, format,
          width, height, bytes, folder, category, uploaded_by_admin_id)
       VALUES ${placeholders}
       ON DUPLICATE KEY UPDATE
         secure_url = VALUES(secure_url),
         original_filename = VALUES(original_filename),
         format = VALUES(format),
         width = VALUES(width),
         height = VALUES(height),
         bytes = VALUES(bytes),
         folder = VALUES(folder),
         category = VALUES(category)`,
      params,
    );
    synced += batch.length;
  }

  return synced;
}

export async function getMediaAssetById(id: number): Promise<MediaAssetRecord | null> {
  const rows = await query<MediaAssetRow[]>(
    `SELECT id, cloudinary_public_id, secure_url, original_filename, resource_type, format,
            width, height, bytes, folder, category, alt_text, uploaded_by_admin_id,
            created_at, updated_at
     FROM media_assets
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  if (rows.length === 0) return null;
  const refs = await findMediaAssetReferences({
    secureUrl: rows[0].secure_url,
    publicId: rows[0].cloudinary_public_id,
  });
  return mapMediaRow(rows[0], refs);
}

export async function getMediaAssetByPublicId(
  publicId: string,
): Promise<MediaAssetRecord | null> {
  const rows = await query<MediaAssetRow[]>(
    `SELECT id, cloudinary_public_id, secure_url, original_filename, resource_type, format,
            width, height, bytes, folder, category, alt_text, uploaded_by_admin_id,
            created_at, updated_at
     FROM media_assets
     WHERE cloudinary_public_id = ?
     LIMIT 1`,
    [publicId],
  );
  if (rows.length === 0) return null;
  const refs = await findMediaAssetReferences({
    secureUrl: rows[0].secure_url,
    publicId: rows[0].cloudinary_public_id,
  });
  return mapMediaRow(rows[0], refs);
}

/**
 * Resolves the Cloudinary public_id stored in `media_assets` for an image URL saved in a CMS record.
 * Returns null for local `/images/...` paths or external non-media_assets URLs.
 */
export async function resolvePublicIdForImageUrl(
  imageUrl: string | null | undefined,
  explicitPublicId?: string | null,
): Promise<string | null> {
  const trimmedUrl = (imageUrl ?? "").trim();
  if (!trimmedUrl || trimmedUrl.startsWith("/")) {
    return null;
  }

  interface MatchRow extends RowDataPacket {
    cloudinary_public_id: string;
    secure_url: string;
  }

  const trimmedPid = (explicitPublicId ?? "").trim();
  if (trimmedPid) {
    const byPid = await query<MatchRow[]>(
      "SELECT cloudinary_public_id, secure_url FROM media_assets WHERE cloudinary_public_id = ? LIMIT 1",
      [trimmedPid],
    );
    if (
      byPid.length > 0 &&
      (byPid[0].secure_url === trimmedUrl || trimmedUrl.includes(byPid[0].cloudinary_public_id))
    ) {
      return byPid[0].cloudinary_public_id;
    }
  }

  const byUrl = await query<MatchRow[]>(
    "SELECT cloudinary_public_id, secure_url FROM media_assets WHERE secure_url = ? LIMIT 1",
    [trimmedUrl],
  );
  if (byUrl.length > 0) {
    return byUrl[0].cloudinary_public_id;
  }

  return null;
}

/**
 * Checks all CMS content tables (URL columns, public_id columns, blog markdown body, and page extra_json)
 * for any reference to a given asset URL or Cloudinary public_id before allowing deletion.
 */
export async function findMediaAssetReferences(input: {
  secureUrl: string;
  publicId: string;
}): Promise<MediaUsageReference[]> {
  const refs: MediaUsageReference[] = [];
  const url = input.secureUrl.trim();
  const pid = input.publicId.trim();
  if (!url && !pid) return refs;

  const urlLike = url ? `%${escapeLikeBang(url)}%` : "";
  const pidLike = pid ? `%${escapeLikeBang(pid)}%` : "";

  interface DestRefRow extends RowDataPacket {
    id: number;
    name: string;
  }
  interface SvcRefRow extends RowDataPacket {
    id: number;
    title: string;
  }
  interface TestRefRow extends RowDataPacket {
    id: number;
    student_name: string;
  }
  interface AcceptedStudentRefRow extends RowDataPacket {
    id: number;
    student_name: string;
  }
  interface BlogRefRow extends RowDataPacket {
    id: number;
    title: string;
    featured_match: number;
    content_match: number;
  }
  interface UniRefRow extends RowDataPacket {
    id: number;
    name: string;
  }
  interface EventRefRow extends RowDataPacket {
    id: number;
    title: string;
  }
  interface PageSecRefRow extends RowDataPacket {
    id: number;
    page_key: string;
    section_label: string;
  }
  interface SeoRefRow extends RowDataPacket {
    id: number;
    route_path: string;
    page_label: string;
  }
  interface OfficeRefRow extends RowDataPacket {
    id: number;
    office_title: string;
  }
  interface SiteSettingRefRow extends RowDataPacket {
    id: number;
    label: string;
  }

  const [
    destRows,
    svcRows,
    testRows,
    acceptedRows,
    blogRows,
    uniRows,
    eventRows,
    pageSecRows,
    seoRows,
    officeRows,
    settingRows,
  ] = await Promise.all([
    query<DestRefRow[]>(
      "SELECT id, name FROM destinations WHERE image_url = ? OR image_public_id = ?",
      [url, pid],
    ),
    query<SvcRefRow[]>(
      "SELECT id, title FROM services WHERE image_url = ? OR image_public_id = ?",
      [url, pid],
    ),
    query<TestRefRow[]>(
      "SELECT id, student_name FROM testimonials WHERE photo_url = ? OR photo_public_id = ?",
      [url, pid],
    ),
    query<AcceptedStudentRefRow[]>(
      "SELECT id, student_name FROM accepted_students WHERE photo_url = ? OR photo_public_id = ?",
      [url, pid],
    ),
    query<BlogRefRow[]>(
      `SELECT id, title,
              CASE WHEN (? <> '' AND featured_image_url = ?) OR (? <> '' AND featured_image_public_id = ?) THEN 1 ELSE 0 END AS featured_match,
              CASE WHEN content IS NOT NULL AND ((? <> '' AND content LIKE ? ESCAPE '!') OR (? <> '' AND content LIKE ? ESCAPE '!')) THEN 1 ELSE 0 END AS content_match
       FROM blog_posts
       WHERE (? <> '' AND featured_image_url = ?)
          OR (? <> '' AND featured_image_public_id = ?)
          OR (content IS NOT NULL AND ((? <> '' AND content LIKE ? ESCAPE '!') OR (? <> '' AND content LIKE ? ESCAPE '!')))`,
      [
        url, url, pid, pid,
        url, urlLike, pid, pidLike,
        url, url, pid, pid,
        url, urlLike, pid, pidLike,
      ],
    ),
    query<UniRefRow[]>(
      "SELECT id, name FROM partner_universities WHERE logo_url = ? OR logo_public_id = ?",
      [url, pid],
    ),
    query<EventRefRow[]>(
      "SELECT id, title FROM events WHERE image_url = ? OR image_public_id = ?",
      [url, pid],
    ),
    query<PageSecRefRow[]>(
      `SELECT id, page_key, section_label
       FROM page_sections
       WHERE (? <> '' AND image_url = ?)
          OR (? <> '' AND image_public_id = ?)
          OR (extra_json IS NOT NULL AND ((? <> '' AND extra_json LIKE ? ESCAPE '!') OR (? <> '' AND extra_json LIKE ? ESCAPE '!')))`,
      [url, url, pid, pid, url, urlLike, pid, pidLike],
    ),
    query<SeoRefRow[]>(
      "SELECT id, route_path, page_label FROM page_metadata WHERE og_image_url = ? OR og_image_public_id = ?",
      [url, pid],
    ),
    query<OfficeRefRow[]>(
      "SELECT id, office_title FROM office_locations WHERE image_url = ? OR image_public_id = ?",
      [url, pid],
    ),
    query<SiteSettingRefRow[]>(
      `SELECT id, label
       FROM site_settings
       WHERE setting_key IN ('tour_video_thumbnail_url', 'tour_video_thumbnail_public_id')
         AND (setting_value = ? OR setting_value = ?)`,
      [url, pid],
    ),
  ]);

  for (const r of destRows) {
    refs.push({
      entityType: "Destination",
      entityId: Number(r.id),
      label: r.name,
      editHref: `/admin/destinations/${r.id}`,
    });
  }
  for (const r of svcRows) {
    refs.push({
      entityType: "Service",
      entityId: Number(r.id),
      label: r.title,
      editHref: "/admin/services",
    });
  }
  for (const r of testRows) {
    refs.push({
      entityType: "Testimonial",
      entityId: Number(r.id),
      label: r.student_name,
      editHref: "/admin/testimonials",
    });
  }
  for (const r of acceptedRows) {
    refs.push({
      entityType: "Accepted Student",
      entityId: Number(r.id),
      label: r.student_name,
      editHref: "/admin/accepted-students",
    });
  }
  for (const r of blogRows) {
    refs.push({
      entityType: r.featured_match ? "Blog Post" : "Blog Article Body",
      entityId: Number(r.id),
      label: r.title,
      editHref: "/admin/blogs",
    });
  }
  for (const r of uniRows) {
    refs.push({
      entityType: "Partner University",
      entityId: Number(r.id),
      label: r.name,
      editHref: "/admin/universities",
    });
  }
  for (const r of eventRows) {
    refs.push({
      entityType: "Event",
      entityId: Number(r.id),
      label: r.title,
      editHref: "/admin/events",
    });
  }
  for (const r of pageSecRows) {
    refs.push({
      entityType: "Page Section",
      entityId: Number(r.id),
      label: `${r.page_key} · ${r.section_label}`,
      editHref: `/admin/pages?page=${encodeURIComponent(r.page_key)}`,
    });
  }
  for (const r of seoRows) {
    refs.push({
      entityType: "SEO Metadata",
      entityId: Number(r.id),
      label: `${r.page_label} (${r.route_path})`,
      editHref: "/admin/seo",
    });
  }
  for (const r of officeRows) {
    refs.push({
      entityType: "Office Location",
      entityId: Number(r.id),
      label: r.office_title,
      editHref: "/admin/settings",
    });
  }
  for (const r of settingRows) {
    refs.push({
      entityType: "Site Setting",
      entityId: Number(r.id),
      label: r.label,
      editHref: "/admin/settings",
    });
  }

  return refs;
}

/**
 * Loads all CMS image references in bulk to compute accurate usage counts for Media Library grids.
 */
async function loadBulkReferenceSnapshots() {
  interface RefSnapshotRow extends RowDataPacket {
    entity_type: string;
    entity_id: number;
    label: string;
    edit_href: string;
    url_val: string | null;
    pid_val: string | null;
  }

  interface TextBodyRow extends RowDataPacket {
    entity_type: string;
    entity_id: number;
    label: string;
    edit_href: string;
    body_text: string;
  }

  const [directRows, textRows] = await Promise.all([
    query<RefSnapshotRow[]>(
      `SELECT 'Destination' AS entity_type, id AS entity_id, name AS label, CONCAT('/admin/destinations/', id) AS edit_href, image_url AS url_val, image_public_id AS pid_val FROM destinations
       UNION ALL
       SELECT 'Service', id, title, '/admin/services', image_url, image_public_id FROM services
       UNION ALL
       SELECT 'Testimonial', id, student_name, '/admin/testimonials', photo_url, photo_public_id FROM testimonials
       UNION ALL
       SELECT 'Accepted Student', id, student_name, '/admin/accepted-students', photo_url, photo_public_id FROM accepted_students
       UNION ALL
       SELECT 'Blog Post', id, title, '/admin/blogs', featured_image_url, featured_image_public_id FROM blog_posts
       UNION ALL
       SELECT 'Partner University', id, name, '/admin/universities', logo_url, logo_public_id FROM partner_universities WHERE logo_url IS NOT NULL OR logo_public_id IS NOT NULL
       UNION ALL
       SELECT 'Event', id, title, '/admin/events', image_url, image_public_id FROM events WHERE image_url IS NOT NULL OR image_public_id IS NOT NULL
       UNION ALL
       SELECT 'Page Section', id, CONCAT(page_key, ' · ', section_label), CONCAT('/admin/pages?page=', page_key), image_url, image_public_id FROM page_sections WHERE image_url IS NOT NULL OR image_public_id IS NOT NULL
       UNION ALL
       SELECT 'SEO Metadata', id, CONCAT(page_label, ' (', route_path, ')'), '/admin/seo', og_image_url, og_image_public_id FROM page_metadata WHERE og_image_url IS NOT NULL OR og_image_public_id IS NOT NULL
       UNION ALL
       SELECT 'Office Location', id, office_title, '/admin/settings', image_url, image_public_id FROM office_locations
       UNION ALL
       SELECT 'Site Setting', id, label, '/admin/settings',
              CASE WHEN setting_key = 'tour_video_thumbnail_url' THEN setting_value ELSE NULL END,
              CASE WHEN setting_key = 'tour_video_thumbnail_public_id' THEN setting_value ELSE NULL END
       FROM site_settings
       WHERE setting_key IN ('tour_video_thumbnail_url', 'tour_video_thumbnail_public_id')
         AND setting_value <> ''`,
    ),
    query<TextBodyRow[]>(
      `SELECT 'Blog Article Body' AS entity_type, id AS entity_id, title AS label, '/admin/blogs' AS edit_href, content AS body_text FROM blog_posts WHERE content IS NOT NULL AND content <> ''
       UNION ALL
       SELECT 'Page Section', id, CONCAT(page_key, ' · ', section_label), CONCAT('/admin/pages?page=', page_key), extra_json FROM page_sections WHERE extra_json IS NOT NULL AND extra_json <> ''`,
    ),
  ]);

  return { directRows, textRows };
}

export interface ListMediaFilter {
  search?: string;
  category?: string;
  sort?: "newest" | "oldest" | "name";
  page?: number;
  pageSize?: number;
}

export async function listMediaAssetsForAdmin(filter: ListMediaFilter = {}): Promise<{
  items: MediaAssetRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const page = Math.max(1, Math.trunc(filter.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.trunc(filter.pageSize ?? 24)));
  const offset = (page - 1) * pageSize;

  const whereClauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.category && filter.category !== "all" && isValidMediaCategory(filter.category)) {
    whereClauses.push("category = ?");
    params.push(filter.category);
  }

  if (filter.search && filter.search.trim()) {
    const q = `%${escapeLikeBang(filter.search.trim())}%`;
    whereClauses.push(
      "(original_filename LIKE ? ESCAPE '!' OR cloudinary_public_id LIKE ? ESCAPE '!' OR folder LIKE ? ESCAPE '!')",
    );
    params.push(q, q, q);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  let orderSql = "ORDER BY created_at DESC, id DESC";
  if (filter.sort === "oldest") {
    orderSql = "ORDER BY created_at ASC, id ASC";
  } else if (filter.sort === "name") {
    orderSql = "ORDER BY original_filename ASC, id DESC";
  }

  interface CountRow extends RowDataPacket {
    cnt: number;
  }
  const [countRows, rows] = await Promise.all([
    query<CountRow[]>(`SELECT COUNT(*) AS cnt FROM media_assets ${whereSql}`, params),
    query<MediaAssetRow[]>(
      `SELECT id, cloudinary_public_id, secure_url, original_filename, resource_type, format,
              width, height, bytes, folder, category, alt_text, uploaded_by_admin_id,
              created_at, updated_at
       FROM media_assets
       ${whereSql}
       ${orderSql}
       LIMIT ${pageSize} OFFSET ${offset}`,
      params,
    ),
  ]);
  const total = countRows.length > 0 ? Number(countRows[0].cnt) : 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (rows.length === 0) {
    return { items: [], total, page, pageSize, totalPages };
  }

  const { directRows, textRows } = await loadBulkReferenceSnapshots();
  const items = rows.map((row) => {
    const refs: MediaUsageReference[] = [];
    const seenKeys = new Set<string>();

    for (const dr of directRows) {
      if (dr.url_val === row.secure_url || dr.pid_val === row.cloudinary_public_id) {
        const key = `${dr.entity_type}:${dr.entity_id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          refs.push({
            entityType: dr.entity_type,
            entityId: Number(dr.entity_id),
            label: dr.label,
            editHref: dr.edit_href,
          });
        }
      }
    }

    for (const tr of textRows) {
      if (
        tr.body_text.includes(row.secure_url) ||
        tr.body_text.includes(row.cloudinary_public_id)
      ) {
        const key = `${tr.entity_type}:${tr.entity_id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          refs.push({
            entityType: tr.entity_type,
            entityId: Number(tr.entity_id),
            label: tr.label,
            editHref: tr.edit_href,
          });
        }
      }
    }

    return mapMediaRow(row, refs);
  });

  return { items, total, page, pageSize, totalPages };
}

/**
 * Lightweight cached media list for CMS MediaPicker fields (avoids expensive 11-table reference scans).
 */
export async function listMediaAssetsForPicker(limit = 100): Promise<MediaAssetRecord[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.media);

  const safeLimit = Math.min(200, Math.max(1, Math.trunc(limit)));
  const rows = await query<MediaAssetRow[]>(
    `SELECT id, cloudinary_public_id, secure_url, original_filename, resource_type, format,
            width, height, bytes, folder, category, alt_text, uploaded_by_admin_id,
            created_at, updated_at
     FROM media_assets
     ORDER BY created_at DESC, id DESC
     LIMIT ${safeLimit}`,
  );
  return rows.map((row) => mapMediaRow(row));
}

export async function deleteMediaAssetById(id: number): Promise<void> {
  await execute("DELETE FROM media_assets WHERE id = ?", [id]);
}

export async function deleteMediaAssetByPublicId(publicId: string): Promise<void> {
  await execute("DELETE FROM media_assets WHERE cloudinary_public_id = ?", [publicId]);
}
