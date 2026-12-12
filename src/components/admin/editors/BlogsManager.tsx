"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  ImagePlus,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { BlogPost } from "@/types";
import type { MediaAssetItem } from "@/lib/media-library";
import { SafeMarkdownContent } from "@/lib/markdown";
import { slugify } from "@/lib/admin-validation";
import {
  deleteBlogPostAction,
  moveBlogOrderAction,
  saveBlogPostAction,
  toggleBlogFeaturedAction,
  updateBlogStatusAction,
} from "@/app/admin/actions/blogs";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import {
  StatusBanner,
  useUnsavedChangesWarning,
  type AdminBannerMessage,
} from "@/components/admin/StatusBanner";

interface BlogsManagerProps {
  initialPosts: BlogPost[];
  mediaAssets: MediaAssetItem[];
}

const STATUS_BADGE: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-800 border-emerald-200",
  draft: "bg-amber-50 text-amber-800 border-amber-200",
  archived: "bg-slate-100 text-slate-600 border-slate-200",
};

export function BlogsManager({ initialPosts, mediaAssets }: BlogsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [insertImageOpen, setInsertImageOpen] = useState(false);
  const [inlineImageUrl, setInlineImageUrl] = useState("");
  const [inlineImageAlt, setInlineImageAlt] = useState("");
  const contentTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [formState, setFormState] = useState({
    id: undefined as number | undefined,
    title: "",
    slug: "",
    category: "Study Abroad",
    excerpt: "",
    content: "",
    featuredImageUrl: "",
    featuredImageAlt: "",
    featuredImagePublicId: null as string | null,
    status: "published" as "draft" | "published" | "archived",
    isFeatured: false,
    publishedAt: "",
    seoTitle: "",
    seoDescription: "",
    displayOrder: initialPosts.length + 1,
  });

  useUnsavedChangesWarning(dirty && editorOpen);

  const openCreate = () => {
    setFormState({
      id: undefined,
      title: "",
      slug: "",
      category: "Study Abroad",
      excerpt: "",
      content: "",
      featuredImageUrl: "",
      featuredImageAlt: "",
      featuredImagePublicId: null,
      status: "draft",
      isFeatured: false,
      publishedAt: "",
      seoTitle: "",
      seoDescription: "",
      displayOrder: initialPosts.length + 1,
    });
    setInsertImageOpen(false);
    setInlineImageUrl("");
    setInlineImageAlt("");
    setPreviewMode(false);
    setDirty(false);
    setEditorOpen(true);
  };

  const openEdit = (post: BlogPost) => {
    setFormState({
      id: post.id,
      title: post.title,
      slug: post.slug,
      category: post.category,
      excerpt: post.excerpt,
      content: post.content ?? "",
      featuredImageUrl: post.image.src,
      featuredImageAlt: post.image.alt,
      featuredImagePublicId: post.image.publicId ?? null,
      status: post.status ?? "published",
      isFeatured: Boolean(post.isFeatured),
      publishedAt: post.publishedAt ? post.publishedAt.slice(0, 10) : "",
      seoTitle: post.seoTitle ?? "",
      seoDescription: post.seoDescription ?? "",
      displayOrder: post.displayOrder ?? 1,
    });
    setInsertImageOpen(false);
    setInlineImageUrl("");
    setInlineImageAlt("");
    setPreviewMode(false);
    setDirty(false);
    setEditorOpen(true);
  };

  const filtered = useMemo(
    () =>
      initialPosts.filter((p) => {
        if (statusFilter !== "all" && (p.status ?? "published") !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.slug.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [initialPosts, search, statusFilter],
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveBlogPostAction(formState);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setDirty(false);
        setEditorOpen(false);
        router.refresh();
      }
    });
  };

  return (
    <div>
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      {/* Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="w-full rounded-xl border border-line bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-navy focus:bg-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
          >
            <option value="all">All Statuses ({initialPosts.length})</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Article
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Article</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Body</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((post, idx) => {
                const postId = post.id!;
                const st = post.status ?? "published";
                return (
                  <tr key={postId} className="hover:bg-surface/40">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <span className="w-6 text-xs font-semibold text-muted">
                          #{post.displayOrder}
                        </span>
                        <button
                          type="button"
                          disabled={isPending || idx === 0}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await moveBlogOrderAction(postId, "up");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          aria-label="Move article up"
                          className="rounded p-1 text-muted hover:text-navy disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending || idx === filtered.length - 1}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await moveBlogOrderAction(postId, "down");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          aria-label="Move article down"
                          className="rounded p-1 text-muted hover:text-navy disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={post.image.src}
                            alt={post.image.alt}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <p className="truncate font-medium text-navy-deep">{post.title}</p>
                          <p className="truncate text-xs text-muted">/blog/{post.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-body">{post.category}</td>
                    <td className="px-4 py-3 text-xs">
                      {post.content && post.content.trim().length > 0 ? (
                        <span className="text-emerald-700 font-medium">Full body</span>
                      ) : (
                        <span className="text-muted">Excerpt only</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label={`Status for ${post.title}`}
                          value={st}
                          disabled={isPending}
                          onChange={(e) => {
                            const nextStatus = e.target.value as "draft" | "published" | "archived";
                            startTransition(async () => {
                              const res = await updateBlogStatusAction(postId, nextStatus);
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            });
                          }}
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium outline-none ${
                            STATUS_BADGE[st] ?? STATUS_BADGE.published
                          }`}
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                          <option value="archived">Archived</option>
                        </select>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await toggleBlogFeaturedAction(postId);
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          title={post.isFeatured ? "Featured article" : "Mark as featured"}
                          aria-label={post.isFeatured ? "Featured article" : "Mark as featured"}
                          className={`rounded p-1 ${
                            post.isFeatured
                              ? "text-amber-500"
                              : "text-slate-300 hover:text-amber-400"
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${post.isFeatured ? "fill-amber-400" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {st === "published" && (
                          <a
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-line p-1.5 text-muted hover:text-navy"
                            title="Preview live article"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(post)}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(post)}
                          aria-label={`Delete ${post.title}`}
                          className="rounded-lg border border-line p-1.5 text-muted hover:border-brand-red hover:text-brand-red"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">
                    No blog posts match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Blog Editor Modal with Markdown + Safe Preview */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Blog article editor"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {formState.id ? `Edit Article: ${formState.title}` : "Create New Article"}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode((p) => !p)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    previewMode
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-white text-navy-deep hover:bg-surface"
                  }`}
                >
                  {previewMode ? "Back to Editor" : "Preview Article"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg p-1.5 text-muted hover:bg-surface"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {previewMode ? (
              <div className="overflow-y-auto p-6 space-y-5">
                <div className="rounded-2xl border border-line bg-surface p-6">
                  <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-medium text-navy uppercase">
                    {formState.category}
                  </span>
                  <h3 className="mt-3 !text-2xl !font-semibold text-navy-deep">
                    {formState.title || "Untitled Article"}
                  </h3>
                  <p className="mt-3 text-base text-body">{formState.excerpt}</p>
                  <div className="mt-6 border-t border-line pt-6">
                    {formState.content.trim() ? (
                      <SafeMarkdownContent markdown={formState.content} />
                    ) : (
                      <p className="text-sm text-muted italic">
                        No full article body yet — public page will display the &ldquo;Full
                        Article Content Pending&rdquo; notice alongside the excerpt.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">
                      Title <span className="text-brand-red">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDirty(true);
                        setFormState((p) => ({
                          ...p,
                          title: val,
                          slug: p.id ? p.slug : slugify(val),
                        }));
                      }}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">
                      URL Slug <span className="text-brand-red">*</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={formState.slug}
                        onChange={(e) => {
                          setDirty(true);
                          setFormState((p) => ({ ...p, slug: e.target.value }));
                        }}
                        className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFormState((p) => ({ ...p, slug: slugify(p.title) }))
                        }
                        className="shrink-0 rounded-xl border border-line px-2.5 text-xs text-navy hover:bg-surface"
                      >
                        Generate
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">
                      Category <span className="text-brand-red">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.category}
                      onChange={(e) => {
                        setDirty(true);
                        setFormState((p) => ({ ...p, category: e.target.value }));
                      }}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">Status</label>
                    <select
                      value={formState.status}
                      onChange={(e) => {
                        setDirty(true);
                        setFormState((p) => ({
                          ...p,
                          status: e.target.value as "draft" | "published" | "archived",
                        }));
                      }}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">
                      Publication Date
                    </label>
                    <input
                      type="date"
                      value={formState.publishedAt}
                      onChange={(e) => {
                        setDirty(true);
                        setFormState((p) => ({ ...p, publishedAt: e.target.value }));
                      }}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formState.displayOrder}
                      onChange={(e) => {
                        setDirty(true);
                        setFormState((p) => ({
                          ...p,
                          displayOrder: Number(e.target.value) || 0,
                        }));
                      }}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Excerpt <span className="text-brand-red">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={formState.excerpt}
                    onChange={(e) => {
                      setDirty(true);
                      setFormState((p) => ({ ...p, excerpt: e.target.value }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-navy-deep">
                      Full Article Body (Markdown supported — leave blank if pending)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-muted">
                        Supports ## headings, **bold**, *italic*, - lists, &gt; quotes, [links](url), ![alt](image)
                      </span>
                      <button
                        type="button"
                        onClick={() => setInsertImageOpen((o) => !o)}
                        className="inline-flex items-center gap-1 rounded-lg border border-navy bg-white px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-navy hover:text-white"
                      >
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        {insertImageOpen ? "Close Image Insert" : "Insert Article Image"}
                      </button>
                    </div>
                  </div>

                  {insertImageOpen && (
                    <div className="mb-3 space-y-3 rounded-2xl border border-navy/25 bg-surface/60 p-4">
                      <MediaPicker
                        label="Article Image to Insert"
                        category="blogs"
                        value={inlineImageUrl}
                        altValue={inlineImageAlt}
                        assets={mediaAssets}
                        idPrefix="blog-inline-img"
                        onChangeUrl={(url) => setInlineImageUrl(url)}
                        onChangeAlt={(alt) => setInlineImageAlt(alt)}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setInsertImageOpen(false)}
                          className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-body"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={!inlineImageUrl.trim()}
                          onClick={() => {
                            const url = inlineImageUrl.trim();
                            if (!url) return;
                            const cleanAlt = (inlineImageAlt.trim() || "Article illustration").replace(
                              /[\[\]]/g,
                              "",
                            );
                            const snippet = `\n\n![${cleanAlt}](${url})\n\n`;
                            const textarea = contentTextareaRef.current;
                            const start = textarea?.selectionStart ?? formState.content.length;
                            const end = textarea?.selectionEnd ?? formState.content.length;
                            const nextContent =
                              formState.content.slice(0, start) +
                              snippet +
                              formState.content.slice(end);
                            setDirty(true);
                            setFormState((p) => ({ ...p, content: nextContent }));
                            setInlineImageUrl("");
                            setInlineImageAlt("");
                            setInsertImageOpen(false);
                          }}
                          className="rounded-lg bg-brand-red px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-red-dark disabled:opacity-50"
                        >
                          Insert Image into Article
                        </button>
                      </div>
                    </div>
                  )}

                  <textarea
                    ref={contentTextareaRef}
                    rows={8}
                    value={formState.content}
                    onChange={(e) => {
                      setDirty(true);
                      setFormState((p) => ({ ...p, content: e.target.value }));
                    }}
                    placeholder="Write full article content in Markdown..."
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 font-mono text-xs leading-relaxed outline-none focus:border-navy"
                  />
                </div>

                <MediaPicker
                  key={formState.id ?? "blog-new"}
                  label="Featured Image"
                  category="blogs"
                  value={formState.featuredImageUrl}
                  altValue={formState.featuredImageAlt}
                  publicIdValue={formState.featuredImagePublicId}
                  assets={mediaAssets}
                  required
                  idPrefix="blog-modal"
                  onChangeUrl={(url) => {
                    setDirty(true);
                    setFormState((p) => ({ ...p, featuredImageUrl: url }));
                  }}
                  onChangeAlt={(alt) => {
                    setDirty(true);
                    setFormState((p) => ({ ...p, featuredImageAlt: alt }));
                  }}
                  onChangePublicId={(pid) => {
                    setDirty(true);
                    setFormState((p) => ({ ...p, featuredImagePublicId: pid }));
                  }}
                  onChangeMedia={({ url, publicId }) => {
                    setDirty(true);
                    setFormState((p) => ({
                      ...p,
                      featuredImageUrl: url,
                      featuredImagePublicId: publicId,
                    }));
                  }}
                />

                <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">
                      SEO Title
                    </label>
                    <input
                      type="text"
                      value={formState.seoTitle}
                      onChange={(e) => {
                        setDirty(true);
                        setFormState((p) => ({ ...p, seoTitle: e.target.value }));
                      }}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-navy-deep">
                      SEO Description
                    </label>
                    <input
                      type="text"
                      value={formState.seoDescription}
                      onChange={(e) => {
                        setDirty(true);
                        setFormState((p) => ({ ...p, seoDescription: e.target.value }));
                      }}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-navy-deep">
                  <input
                    type="checkbox"
                    checked={formState.isFeatured}
                    onChange={(e) => {
                      setDirty(true);
                      setFormState((p) => ({ ...p, isFeatured: e.target.checked }));
                    }}
                    className="h-4 w-4 rounded border-line"
                  />
                  <span>Featured article (highlighted at the top of /blog)</span>
                </label>

                <div className="flex justify-end gap-3 border-t border-line pt-4">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body hover:bg-surface"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-xl bg-navy px-5 py-2 text-sm font-medium text-white hover:bg-navy-deep disabled:opacity-60"
                  >
                    {isPending ? "Saving..." : "Save Article"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? "article"}"?`}
        description="This permanently deletes the article from the database."
        busy={isPending}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          const id = deleteTarget.id;
          startTransition(async () => {
            const res = await deleteBlogPostAction(id);
            setBanner({ type: res.ok ? "success" : "error", text: res.message });
            setDeleteTarget(null);
            if (res.ok) router.refresh();
          });
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
