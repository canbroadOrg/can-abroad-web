import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { blogTag, CACHE_TAGS } from "@/lib/cache-tags";
import type { BlogPost, QueryResult } from "@/types";

interface BlogRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string | null;
  featured_image_url: string;
  featured_image_alt: string;
  featured_image_public_id: string | null;
  status: string;
  is_featured: number;
  published_at: Date | string | null;
  seo_title: string | null;
  seo_description: string | null;
  display_order: number;
}

function toIsoOrNull(val: Date | string | null): string | null {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.toISOString();
  const str = String(val).trim();
  return str.length > 0 ? str : null;
}

function mapBlog(row: BlogRow): BlogPost {
  const normalizedStatus =
    row.status === "draft" || row.status === "archived" ? row.status : "published";

  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    category: row.category,
    excerpt: row.excerpt,
    content: row.content,
    image: {
      src: row.featured_image_url,
      alt: row.featured_image_alt,
      publicId: row.featured_image_public_id ?? null,
    },
    status: normalizedStatus,
    isFeatured: Boolean(row.is_featured),
    publishedAt: toIsoOrNull(row.published_at),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    displayOrder: Number(row.display_order),
  };
}

async function fetchPublishedBlogPostsCached(): Promise<BlogPost[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.blogs);

  const rows = await query<BlogRow[]>(
    `SELECT id, slug, title, category, excerpt, content, featured_image_url, featured_image_alt, featured_image_public_id,
            status, is_featured, published_at, seo_title, seo_description, display_order
     FROM blog_posts
     WHERE status = 'published'
     ORDER BY is_featured DESC, display_order ASC, id ASC`,
  );

  return rows.map(mapBlog);
}

async function fetchPublishedBlogPostBySlugCached(slug: string): Promise<BlogPost | null> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.blogs, blogTag(slug));

  const rows = await query<BlogRow[]>(
    `SELECT id, slug, title, category, excerpt, content, featured_image_url, featured_image_alt, featured_image_public_id,
            status, is_featured, published_at, seo_title, seo_description, display_order
     FROM blog_posts
     WHERE slug = ? AND status = 'published'
     LIMIT 1`,
    [slug],
  );

  return rows.length > 0 ? mapBlog(rows[0]) : null;
}

export async function getPublishedBlogPosts(): Promise<QueryResult<BlogPost[]>> {
  try {
    const data = await fetchPublishedBlogPostsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/blogs] Failed to fetch published blog posts:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export async function getPublishedBlogPostBySlug(
  slug: string,
): Promise<QueryResult<BlogPost | null>> {
  try {
    const data = await fetchPublishedBlogPostBySlugCached(slug);
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      `[queries/blogs] Failed to fetch blog post "${slug}":`,
      err instanceof Error ? err.message : String(err),
    );
    return { data: null, dbAvailable: false };
  }
}

export async function getPublishedBlogSlugs(): Promise<string[]> {
  const { data } = await getPublishedBlogPosts();
  return data.map((b) => b.slug);
}

export async function getAllBlogPostsForAdmin(): Promise<BlogPost[]> {
  const rows = await query<BlogRow[]>(
    `SELECT id, slug, title, category, excerpt, content, featured_image_url, featured_image_alt, featured_image_public_id,
            status, is_featured, published_at, seo_title, seo_description, display_order
     FROM blog_posts
     ORDER BY display_order ASC, id DESC`,
  );
  return rows.map(mapBlog);
}

export async function getBlogPostByIdForAdmin(id: number): Promise<BlogPost | null> {
  const rows = await query<BlogRow[]>(
    `SELECT id, slug, title, category, excerpt, content, featured_image_url, featured_image_alt, featured_image_public_id,
            status, is_featured, published_at, seo_title, seo_description, display_order
     FROM blog_posts
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows.length > 0 ? mapBlog(rows[0]) : null;
}

export interface BlogSitemapEntry {
  slug: string;
  updatedAt: Date | null;
}

async function fetchBlogSitemapCached(): Promise<BlogSitemapEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.blogs);

  interface SitemapRow extends RowDataPacket {
    slug: string;
    last_mod: Date | string | null;
  }

  const rows = await query<SitemapRow[]>(
    `SELECT slug, COALESCE(updated_at, published_at) AS last_mod
     FROM blog_posts
     WHERE status = 'published'
     ORDER BY display_order ASC, COALESCE(published_at, created_at) DESC, id DESC`,
  );
  return rows.map((r) => ({
    slug: r.slug,
    updatedAt: r.last_mod ? new Date(r.last_mod) : null,
  }));
}

export async function getBlogSitemapEntries(): Promise<QueryResult<BlogSitemapEntry[]>> {
  try {
    const data = await fetchBlogSitemapCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/blogs] Failed to fetch sitemap entries:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}
