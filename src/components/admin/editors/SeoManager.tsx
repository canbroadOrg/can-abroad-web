"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Edit3, ExternalLink, Search, X } from "lucide-react";
import type { MediaAssetItem } from "@/lib/media-library";
import type { PageMetadataRecord } from "@/types";
import { PRODUCTION_SITE_URL, normalizeSiteUrl } from "@/config/site";
import { savePageMetadataAction } from "@/app/admin/actions/seo";
import { MediaPicker } from "@/components/admin/MediaPicker";
import {
  StatusBanner,
  useUnsavedChangesWarning,
  type AdminBannerMessage,
} from "@/components/admin/StatusBanner";

export function SeoManager({
  initialItems,
  mediaAssets,
  siteUrl,
}: {
  initialItems: PageMetadataRecord[];
  mediaAssets: MediaAssetItem[];
  siteUrl?: string;
}) {
  const previewDomain = (normalizeSiteUrl(siteUrl) || PRODUCTION_SITE_URL)
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<PageMetadataRecord | null>(null);

  const [formState, setFormState] = useState({
    seoTitle: "",
    seoDescription: "",
    ogImageUrl: "",
    ogImageAlt: "",
    ogImagePublicId: null as string | null,
    noIndex: false,
  });

  const isDirty = useMemo(() => {
    if (!editing) return false;
    return (
      formState.seoTitle !== editing.seoTitle ||
      formState.seoDescription !== editing.seoDescription ||
      formState.ogImageUrl !== (editing.ogImageUrl ?? "") ||
      formState.ogImageAlt !== (editing.ogImageAlt ?? "") ||
      formState.noIndex !== editing.noIndex
    );
  }, [editing, formState]);

  useUnsavedChangesWarning(isDirty);

  const filtered = initialItems.filter((item) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      item.pageLabel.toLowerCase().includes(q) ||
      item.routePath.toLowerCase().includes(q) ||
      item.seoTitle.toLowerCase().includes(q)
    );
  });

  const openEdit = (item: PageMetadataRecord) => {
    setEditing(item);
    setFormState({
      seoTitle: item.seoTitle,
      seoDescription: item.seoDescription,
      ogImageUrl: item.ogImageUrl ?? "",
      ogImageAlt: item.ogImageAlt ?? "",
      ogImagePublicId: item.ogImagePublicId ?? null,
      noIndex: item.noIndex,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const res = await savePageMetadataAction({
        id: editing.id,
        ...formState,
      });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setEditing(null);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs">
        <div className="relative w-full max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter routes or titles..."
            className="w-full rounded-xl border border-line py-2 pr-3 pl-9 text-sm outline-none focus:border-navy"
          />
        </div>
        <p className="text-xs text-muted">{filtered.length} route metadata entries</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Page / Route</th>
                <th className="px-4 py-3 font-medium">SEO Title</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium">Indexing</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface/40">
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <div className="font-semibold text-navy-deep">{item.pageLabel}</div>
                    <a
                      href={item.routePath}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-navy"
                    >
                      {item.routePath}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </td>
                  <td className="max-w-xs px-4 py-3.5 align-top">
                    <p className="font-medium text-body">{item.seoTitle}</p>
                    <p className="mt-0.5 text-xs text-muted">{item.seoTitle.length} chars</p>
                  </td>
                  <td className="max-w-md px-4 py-3.5 align-top">
                    <p className="line-clamp-2 text-xs text-muted">{item.seoDescription}</p>
                  </td>
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.noIndex
                          ? "bg-amber-50 text-amber-800"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {item.noIndex ? "noindex" : "Indexable"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-deep"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit SEO
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="seo-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-brand-red uppercase">{editing.routePath}</p>
                <h2 id="seo-modal-title" className="!text-lg !font-semibold text-navy-deep">
                  Edit SEO — {editing.pageLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close SEO editor"
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy-deep"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 space-y-5 overflow-y-auto p-6">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-sm font-medium text-navy-deep">SEO Title *</label>
                  <span
                    className={`text-xs ${
                      formState.seoTitle.length > 65 ? "text-amber-700" : "text-muted"
                    }`}
                  >
                    {formState.seoTitle.length} / 160 chars
                  </span>
                </div>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={formState.seoTitle}
                  onChange={(e) => setFormState({ ...formState, seoTitle: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-sm font-medium text-navy-deep">
                    Meta Description *
                  </label>
                  <span
                    className={`text-xs ${
                      formState.seoDescription.length > 160 ? "text-amber-700" : "text-muted"
                    }`}
                  >
                    {formState.seoDescription.length} / 500 chars
                  </span>
                </div>
                <textarea
                  rows={3}
                  required
                  maxLength={500}
                  value={formState.seoDescription}
                  onChange={(e) => setFormState({ ...formState, seoDescription: e.target.value })}
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>

              <MediaPicker
                key={`seo-og-${editing.id}`}
                label="Open Graph Share Image (Optional)"
                category="pages"
                value={formState.ogImageUrl}
                altValue={formState.ogImageAlt}
                publicIdValue={formState.ogImagePublicId}
                onChangeUrl={(url) =>
                  setFormState((prev) => ({ ...prev, ogImageUrl: url }))
                }
                onChangeAlt={(alt) =>
                  setFormState((prev) => ({ ...prev, ogImageAlt: alt }))
                }
                onChangePublicId={(pid) =>
                  setFormState((prev) => ({ ...prev, ogImagePublicId: pid }))
                }
                onChangeMedia={({ url, publicId }) =>
                  setFormState((prev) => ({
                    ...prev,
                    ogImageUrl: url,
                    ogImagePublicId: publicId,
                  }))
                }
                assets={mediaAssets}
                idPrefix={`seo-og-${editing.id}`}
              />

              <label className="flex items-center gap-2.5 text-sm font-medium text-navy-deep">
                <input
                  type="checkbox"
                  checked={formState.noIndex}
                  onChange={(e) => setFormState({ ...formState, noIndex: e.target.checked })}
                  className="h-4 w-4 rounded border-line text-navy"
                />
                Prevent search engines from indexing this route (`noindex`)
              </label>

              {/* Search Engine Preview */}
              <div className="rounded-xl border border-line bg-surface/60 p-4">
                <p className="mb-2 text-xs font-semibold text-muted uppercase">
                  Search Snippet Preview
                </p>
                <p className="text-xs text-emerald-700">{previewDomain}{editing.routePath}</p>
                <p className="mt-0.5 text-base font-medium text-blue-800">
                  {formState.seoTitle || "Untitled Page"}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-body">
                  {formState.seoDescription || "Add a meta description..."}
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body hover:bg-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-brand-red px-5 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save SEO"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
