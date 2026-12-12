import "server-only";

import type { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import type { EnquiryRecord, EnquiryStatus } from "@/types";

interface EnquiryRow extends RowDataPacket {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  destination_name: string | null;
  destination_id: number | null;
  study_level: string | null;
  message: string | null;
  source_page: string;
  status: string;
  admin_notes: string | null;
  assigned_admin_id: number | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function toIso(val: Date | string): string {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? "" : val.toISOString();
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? String(val) : parsed.toISOString();
}

function normalizeStatus(status: string): EnquiryStatus {
  if (
    status === "new" ||
    status === "contacted" ||
    status === "in_progress" ||
    status === "closed" ||
    status === "spam"
  ) {
    return status;
  }
  return "new";
}

function mapEnquiry(row: EnquiryRow): EnquiryRecord {
  return {
    id: Number(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    destinationName: row.destination_name,
    destinationId: row.destination_id ? Number(row.destination_id) : null,
    studyLevel: row.study_level,
    message: row.message,
    sourcePage: row.source_page,
    status: normalizeStatus(row.status),
    adminNotes: row.admin_notes,
    assignedAdminId: row.assigned_admin_id ? Number(row.assigned_admin_id) : null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export async function countRecentEnquiriesByIp(ipAddress: string, minutes = 15): Promise<number> {
  interface CountRow extends RowDataPacket {
    cnt: number;
  }
  const safeMinutes = Math.max(1, Math.min(1440, Math.trunc(minutes)));
  const rows = await query<CountRow[]>(
    `SELECT COUNT(*) AS cnt
     FROM enquiries
     WHERE ip_address = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ${safeMinutes} MINUTE)`,
    [ipAddress],
  );
  return rows.length > 0 ? Number(rows[0].cnt) : 0;
}

export async function insertPublicEnquiry(input: {
  fullName: string;
  email: string;
  phone: string;
  destinationName: string | null;
  studyLevel: string | null;
  message: string | null;
  sourcePage: string;
  ipAddress: string | null;
  userAgent: string | null;
}): Promise<number> {
  interface DestIdRow extends RowDataPacket {
    id: number;
    name: string;
  }

  let destinationId: number | null = null;
  let resolvedDestName = input.destinationName;

  if (input.destinationName) {
    const matches = await query<DestIdRow[]>(
      `SELECT id, name FROM destinations WHERE LOWER(name) = LOWER(?) OR LOWER(slug) = LOWER(?) LIMIT 1`,
      [input.destinationName, input.destinationName],
    );
    if (matches.length > 0) {
      destinationId = Number(matches[0].id);
      resolvedDestName = String(matches[0].name);
    }
  }

  const res = await execute(
    `INSERT INTO enquiries
      (full_name, email, phone, destination_name, destination_id, study_level, message, source_page, status, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`,
    [
      input.fullName,
      input.email,
      input.phone,
      resolvedDestName,
      destinationId,
      input.studyLevel,
      input.message,
      input.sourcePage,
      input.ipAddress,
      input.userAgent,
    ],
  );

  return Number(res.insertId);
}

export interface ListEnquiriesFilter {
  search?: string;
  status?: string;
  destination?: string;
  page?: number;
  pageSize?: number;
}

export async function listEnquiriesForAdmin(filter: ListEnquiriesFilter = {}): Promise<{
  items: EnquiryRecord[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(100, Math.max(5, filter.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const whereClauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.status && filter.status !== "all") {
    whereClauses.push("status = ?");
    params.push(filter.status);
  }

  if (filter.destination && filter.destination !== "all") {
    whereClauses.push("destination_name = ?");
    params.push(filter.destination);
  }

  if (filter.search && filter.search.trim()) {
    const q = `%${filter.search.trim()}%`;
    whereClauses.push("(full_name LIKE ? OR email LIKE ? OR phone LIKE ?)");
    params.push(q, q, q);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  interface CountRow extends RowDataPacket {
    cnt: number;
  }

  const safePageSize = Math.trunc(pageSize);
  const safeOffset = Math.trunc(offset);

  const [countRows, rows] = await Promise.all([
    query<CountRow[]>(`SELECT COUNT(*) AS cnt FROM enquiries ${whereSql}`, params),
    query<EnquiryRow[]>(
      `SELECT id, full_name, email, phone, destination_name, destination_id, study_level,
              message, source_page, status, admin_notes, assigned_admin_id, created_at, updated_at
       FROM enquiries
       ${whereSql}
       ORDER BY created_at DESC, id DESC
       LIMIT ${safePageSize} OFFSET ${safeOffset}`,
      params,
    ),
  ]);
  const total = countRows.length > 0 ? Number(countRows[0].cnt) : 0;

  return {
    items: rows.map(mapEnquiry),
    total,
    page,
    pageSize,
  };
}

export async function getEnquiryByIdForAdmin(id: number): Promise<EnquiryRecord | null> {
  const rows = await query<EnquiryRow[]>(
    `SELECT id, full_name, email, phone, destination_name, destination_id, study_level,
            message, source_page, status, admin_notes, assigned_admin_id, created_at, updated_at
     FROM enquiries
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows.length > 0 ? mapEnquiry(rows[0]) : null;
}

export interface AdminDashboardStats {
  totalDestinations: number;
  activeDestinations: number;
  totalServices: number;
  totalTestimonials: number;
  totalBlogPosts: number;
  publishedBlogPosts: number;
  totalUniversities: number;
  totalCourses: number;
  totalEvents: number;
  totalEnquiries: number;
  newEnquiries: number;
  recentEnquiries: EnquiryRecord[];
  recentUpdates: { entity: string; title: string; updatedAt: string; href: string }[];
}

export async function getDashboardStatsForAdmin(): Promise<AdminDashboardStats> {
  interface SummaryRow extends RowDataPacket {
    total_destinations: number;
    active_destinations: number;
    total_services: number;
    total_testimonials: number;
    total_blog_posts: number;
    published_blog_posts: number;
    total_universities: number;
    total_courses: number;
    total_events: number;
    total_enquiries: number;
    new_enquiries: number;
  }

  interface ActivityRow extends RowDataPacket {
    entity: string;
    title: string;
    updated_at: Date | string;
    href: string;
  }

  const [summaryRows, recentRows, activityRows] = await Promise.all([
    query<SummaryRow[]>(
      `SELECT
        (SELECT COUNT(*) FROM destinations) AS total_destinations,
        (SELECT COUNT(*) FROM destinations WHERE is_active = 1) AS active_destinations,
        (SELECT COUNT(*) FROM services) AS total_services,
        (SELECT COUNT(*) FROM testimonials) AS total_testimonials,
        (SELECT COUNT(*) FROM blog_posts) AS total_blog_posts,
        (SELECT COUNT(*) FROM blog_posts WHERE status = 'published') AS published_blog_posts,
        (SELECT COUNT(*) FROM partner_universities) AS total_universities,
        (SELECT COUNT(*) FROM courses) AS total_courses,
        (SELECT COUNT(*) FROM events) AS total_events,
        (SELECT COUNT(*) FROM enquiries) AS total_enquiries,
        (SELECT COUNT(*) FROM enquiries WHERE status = 'new') AS new_enquiries`,
    ),
    query<EnquiryRow[]>(
      `SELECT id, full_name, email, phone, destination_name, destination_id, study_level,
              message, source_page, status, admin_notes, assigned_admin_id, created_at, updated_at
       FROM enquiries
       ORDER BY created_at DESC, id DESC
       LIMIT 6`,
    ),
    query<ActivityRow[]>(
      `(SELECT 'Destination' AS entity, name AS title, updated_at, CONCAT('/admin/destinations/', id) AS href FROM destinations ORDER BY updated_at DESC LIMIT 3)
       UNION ALL
       (SELECT 'Service' AS entity, title, updated_at, '/admin/services' AS href FROM services ORDER BY updated_at DESC LIMIT 2)
       UNION ALL
       (SELECT 'Blog Post' AS entity, title, updated_at, '/admin/blogs' AS href FROM blog_posts ORDER BY updated_at DESC LIMIT 3)
       UNION ALL
       (SELECT 'Page Section' AS entity, CONCAT(page_key, ' · ', section_label) AS title, updated_at, CONCAT('/admin/pages?page=', page_key) AS href FROM page_sections ORDER BY updated_at DESC LIMIT 3)
       ORDER BY updated_at DESC
       LIMIT 8`,
    ),
  ]);

  const s = summaryRows[0];
  return {
    totalDestinations: Number(s?.total_destinations ?? 0),
    activeDestinations: Number(s?.active_destinations ?? 0),
    totalServices: Number(s?.total_services ?? 0),
    totalTestimonials: Number(s?.total_testimonials ?? 0),
    totalBlogPosts: Number(s?.total_blog_posts ?? 0),
    publishedBlogPosts: Number(s?.published_blog_posts ?? 0),
    totalUniversities: Number(s?.total_universities ?? 0),
    totalCourses: Number(s?.total_courses ?? 0),
    totalEvents: Number(s?.total_events ?? 0),
    totalEnquiries: Number(s?.total_enquiries ?? 0),
    newEnquiries: Number(s?.new_enquiries ?? 0),
    recentEnquiries: recentRows.map(mapEnquiry),
    recentUpdates: activityRows.map((a) => ({
      entity: a.entity,
      title: a.title,
      updatedAt: toIso(a.updated_at),
      href: a.href,
    })),
  };
}
