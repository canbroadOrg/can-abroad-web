"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query, withTransaction } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { blogTag, CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  isValidSlug,
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
  validateImageUrl,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function saveBlogPostAction(input: {
  id?: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content?: string | null;
  featuredImageUrl: string;
  featuredImageAlt: string;
  featuredImagePublicId?: string | null;
  status: "draft" | "published" | "archived";
  isFeatured: boolean;
  publishedAt?: string | null;
  seoTitle?: string;
  seoDescription?: string;
  displayOrder: number;
}): Promise<ActionResult<{ id: number; slug: string }>> {
  try {
    await requireAdminAction();

    const title = input.title.trim();
    const slug = slugify(input.slug || title);
    const category = input.category.trim();
    const excerpt = input.excerpt.trim();
    const content = input.content && input.content.trim() ? input.content.trim() : null;
    const imageUrl = input.featuredImageUrl.trim();
    const imageAlt = input.featuredImageAlt.trim();
    const status =
      input.status === "draft" || input.status === "archived" ? input.status : "published";
    const isFeatured = input.isFeatured ? 1 : 0;
    const seoTitle = (input.seoTitle ?? "").trim() || null;
    const seoDescription = (input.seoDescription ?? "").trim() || null;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);

    let publishedAt: Date | null = null;
    if (input.publishedAt && input.publishedAt.trim()) {
      const parsed = new Date(input.publishedAt.trim());
      if (Number.isNaN(parsed.getTime())) {
        return { ok: false, message: "Invalid publication date." };
      }
      publishedAt = parsed;
    }

    if (!title) return { ok: false, message: "Article title is required." };
    if (!isValidSlug(slug)) return { ok: false, message: "Please provide a valid URL slug." };
    if (!category) return { ok: false, message: "Category is required." };
    if (!excerpt) return { ok: false, message: "Excerpt is required." };
    const imgErr = validateImageUrl(imageUrl, true);
    if (imgErr) return { ok: false, message: imgErr };
    if (!imageAlt) return { ok: false, message: "Featured image alt text is required." };

    const featuredImagePublicId = await resolvePublicIdForImageUrl(
      imageUrl,
      input.featuredImagePublicId,
    );

    interface BlogRow extends RowDataPacket {
      id: number;
      slug: string;
      featured_image_url: string;
      featured_image_public_id: string | null;
    }
    const dup = await query<BlogRow[]>(
      "SELECT id, slug, featured_image_url, featured_image_public_id FROM blog_posts WHERE slug = ? LIMIT 1",
      [slug],
    );

    if (input.id) {
      const existing = await query<BlogRow[]>(
        "SELECT id, slug, featured_image_url, featured_image_public_id FROM blog_posts WHERE id = ? LIMIT 1",
        [input.id],
      );
      if (existing.length === 0) return { ok: false, message: "Blog post not found." };
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Another blog post already uses slug "${slug}".` };
      }

      const oldSlug = existing[0].slug;
      await execute(
        `UPDATE blog_posts
         SET slug = ?, title = ?, category = ?, excerpt = ?, content = ?,
             featured_image_url = ?, featured_image_alt = ?, featured_image_public_id = ?, status = ?, is_featured = ?,
             published_at = ?, seo_title = ?, seo_description = ?, display_order = ?
         WHERE id = ?`,
        [
          slug,
          title,
          category,
          excerpt,
          content,
          imageUrl,
          imageAlt,
          featuredImagePublicId,
          status,
          isFeatured,
          publishedAt,
          seoTitle,
          seoDescription,
          displayOrder,
          input.id,
        ],
      );

      await cleanupReplacedMediaAsset({
        oldUrl: existing[0].featured_image_url,
        oldPublicId: existing[0].featured_image_public_id,
        newUrl: imageUrl,
        newPublicId: featuredImagePublicId,
        contextLabel: `blog_posts#${input.id}`,
      });

      invalidatePublicCaches(
        [
          CACHE_TAGS.blogs,
          blogTag(slug),
          ...(oldSlug !== slug ? [blogTag(oldSlug)] : []),
        ],
        [
          "/",
          "/blog",
          "/sitemap.xml",
          `/blog/${slug}`,
          ...(oldSlug !== slug ? [`/blog/${oldSlug}`] : []),
        ],
      );
      revalidatePath("/admin/blogs");
      return { ok: true, message: `Article "${title}" saved.`, data: { id: input.id, slug } };
    }

    if (dup.length > 0) {
      return { ok: false, message: `Slug "${slug}" is already used by another post.` };
    }

    const res = await execute(
      `INSERT INTO blog_posts
        (slug, title, category, excerpt, content, featured_image_url, featured_image_alt, featured_image_public_id,
         status, is_featured, published_at, seo_title, seo_description, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        title,
        category,
        excerpt,
        content,
        imageUrl,
        imageAlt,
        featuredImagePublicId,
        status,
        isFeatured,
        publishedAt,
        seoTitle,
        seoDescription,
        displayOrder,
      ],
    );

    invalidatePublicCaches(
      [CACHE_TAGS.blogs, blogTag(slug)],
      ["/", "/blog", "/sitemap.xml", `/blog/${slug}`],
    );
    revalidatePath("/admin/blogs");
    return {
      ok: true,
      message: `Article "${title}" created.`,
      data: { id: Number(res.insertId), slug },
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to save blog post." };
  }
}

export async function deleteBlogPostAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const postId = parsePositiveInt(id);
    if (!postId) return { ok: false, message: "Invalid blog post ID." };

    interface Row extends RowDataPacket {
      slug: string;
      title: string;
      featured_image_url: string;
      featured_image_public_id: string | null;
    }
    const rows = await query<Row[]>(
      "SELECT slug, title, featured_image_url, featured_image_public_id FROM blog_posts WHERE id = ? LIMIT 1",
      [postId],
    );
    if (rows.length === 0) return { ok: false, message: "Blog post not found." };

    await execute("DELETE FROM blog_posts WHERE id = ?", [postId]);

    await cleanupReplacedMediaAsset({
      oldUrl: rows[0].featured_image_url,
      oldPublicId: rows[0].featured_image_public_id,
      contextLabel: `blog_posts#${postId} (deleted)`,
    });

    invalidatePublicCaches(
      [CACHE_TAGS.blogs, blogTag(rows[0].slug)],
      ["/", "/blog", "/sitemap.xml", `/blog/${rows[0].slug}`],
    );
    revalidatePath("/admin/blogs");
    return { ok: true, message: `Article "${rows[0].title}" deleted.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete blog post.",
    };
  }
}

export async function updateBlogStatusAction(
  id: number,
  status: "draft" | "published" | "archived",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const postId = parsePositiveInt(id);
    if (!postId) return { ok: false, message: "Invalid blog post ID." };

    interface Row extends RowDataPacket {
      slug: string;
    }
    const rows = await query<Row[]>("SELECT slug FROM blog_posts WHERE id = ? LIMIT 1", [postId]);
    if (rows.length === 0) return { ok: false, message: "Blog post not found." };

    await execute("UPDATE blog_posts SET status = ? WHERE id = ?", [status, postId]);

    invalidatePublicCaches(
      [CACHE_TAGS.blogs, blogTag(rows[0].slug)],
      ["/", "/blog", "/sitemap.xml", `/blog/${rows[0].slug}`],
    );
    revalidatePath("/admin/blogs");
    return { ok: true, message: `Article status changed to ${status}.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update article status.",
    };
  }
}

export async function toggleBlogFeaturedAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const postId = parsePositiveInt(id);
    if (!postId) return { ok: false, message: "Invalid blog post ID." };

    interface Row extends RowDataPacket {
      slug: string;
      is_featured: number;
    }
    const rows = await query<Row[]>(
      "SELECT slug, is_featured FROM blog_posts WHERE id = ? LIMIT 1",
      [postId],
    );
    if (rows.length === 0) return { ok: false, message: "Blog post not found." };

    const nextFeatured = rows[0].is_featured ? 0 : 1;
    await execute("UPDATE blog_posts SET is_featured = ? WHERE id = ?", [nextFeatured, postId]);

    invalidatePublicCaches(
      [CACHE_TAGS.blogs, blogTag(rows[0].slug)],
      ["/", "/blog", `/blog/${rows[0].slug}`],
    );
    revalidatePath("/admin/blogs");
    return {
      ok: true,
      message: nextFeatured ? "Marked as featured article." : "Removed featured flag.",
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to update featured flag.",
    };
  }
}

export async function moveBlogOrderAction(
  id: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const postId = parsePositiveInt(id);
    if (!postId) return { ok: false, message: "Invalid blog post ID." };

    interface Row extends RowDataPacket {
      id: number;
    }
    const all = await query<Row[]>("SELECT id FROM blog_posts ORDER BY display_order ASC, id DESC");
    const idx = all.findIndex((r) => Number(r.id) === postId);
    if (idx === -1) return { ok: false, message: "Blog post not found." };
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= all.length) return { ok: true, message: "Order unchanged." };

    const list = [...all];
    const [moved] = list.splice(idx, 1);
    list.splice(swapIdx, 0, moved);

    await withTransaction(async (conn) => {
      for (let i = 0; i < list.length; i += 1) {
        await conn.execute("UPDATE blog_posts SET display_order = ? WHERE id = ?", [
          i + 1,
          list[i].id,
        ]);
      }
    });

    invalidatePublicCaches([CACHE_TAGS.blogs], ["/", "/blog"]);
    revalidatePath("/admin/blogs");
    return { ok: true, message: "Blog post order updated." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to reorder blog posts.",
    };
  }
}
