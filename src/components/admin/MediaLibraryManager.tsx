"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Expand,
  ExternalLink,
  HardDrive,
  Info,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { MediaAssetItem } from "@/lib/media-library";
import type { MediaAssetRecord } from "@/lib/queries/media";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import {
  formatBytes,
  MEDIA_CATEGORIES,
  MEDIA_CATEGORY_LABELS,
} from "@/lib/media-constants";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";
import { useAdminClientCache } from "@/components/admin/AdminClientCache";
import { AdminMediaGridSkeleton } from "@/components/admin/AdminSkeletons";

function buildMediaPageKey(opts: {
  nextPage: number;
  nextSearch: string;
  nextCategory: string;
  nextSort: "newest" | "oldest" | "name";
}): string {
  return `${opts.nextPage}|${opts.nextSearch.trim().toLowerCase()}|${opts.nextCategory}|${opts.nextSort}`;
}

interface MediaLibraryManagerProps {
  initialItems: MediaAssetRecord[];
  initialTotal: number;
  initialTotalPages: number;
  localAssets: MediaAssetItem[];
  cloudinaryConfigured: boolean;
  cloudinaryMissing: string[];
  cloudinaryCloudName: string | null;
  initialSyncWarning?: string | null;
}

export function MediaLibraryManager({
  initialItems,
  initialTotal,
  initialTotalPages,
  localAssets,
  cloudinaryConfigured,
  cloudinaryMissing,
  cloudinaryCloudName,
  initialSyncWarning = null,
}: MediaLibraryManagerProps) {
  const router = useRouter();
  const adminCache = useAdminClientCache();
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [items, setItems] = useState<MediaAssetRecord[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const initialKey = buildMediaPageKey({
      nextPage: 1,
      nextSearch: "",
      nextCategory: "all",
      nextSort: "newest",
    });
    adminCache?.setMediaPage(initialKey, {
      items: initialItems,
      total: initialTotal,
      totalPages: initialTotalPages,
      page: 1,
    });
  }, [adminCache, initialItems, initialTotal, initialTotalPages]);

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  const [viewSource, setViewSource] = useState<"cloudinary" | "local">("cloudinary");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name">("newest");

  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploaderVisible, setUploaderVisible] = useState(true);
  const [banner, setBanner] = useState<AdminBannerMessage | null>(
    initialSyncWarning ? { type: "error", text: initialSyncWarning } : null,
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [detailAsset, setDetailAsset] = useState<MediaAssetRecord | null>(null);
  const [localPreview, setLocalPreview] = useState<MediaAssetItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetRecord | null>(null);
  const [blockedDeleteTarget, setBlockedDeleteTarget] = useState<MediaAssetRecord | null>(null);

  const fetchMediaPage = useCallback(
    async (
      opts: {
        nextPage: number;
        nextSearch: string;
        nextCategory: string;
        nextSort: "newest" | "oldest" | "name";
      },
      forceRefresh = false,
    ) => {
      const cacheKey = buildMediaPageKey(opts);
      if (!forceRefresh && adminCache) {
        const cached = adminCache.getMediaPage(cacheKey);
        if (cached) {
          setItems(cached.items);
          setTotal(cached.total);
          setTotalPages(cached.totalPages);
          setPage(cached.page);
          return;
        }
      }

      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(opts.nextPage),
          pageSize: "24",
          sort: opts.nextSort,
        });
        if (opts.nextSearch.trim()) params.set("search", opts.nextSearch.trim());
        if (opts.nextCategory !== "all") params.set("category", opts.nextCategory);

        const res = await fetch(`/api/admin/media?${params.toString()}`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          message?: string;
          items?: MediaAssetRecord[];
          total?: number;
          totalPages?: number;
          page?: number;
        } | null;

        if (!res.ok || !json?.ok) {
          setBanner({
            type: "error",
            text: json?.message || "Failed to load media assets.",
          });
          return;
        }

        const pageData = {
          items: json.items ?? [],
          total: json.total ?? 0,
          totalPages: json.totalPages ?? 1,
          page: json.page ?? opts.nextPage,
        };
        adminCache?.setMediaPage(cacheKey, pageData);
        setItems(pageData.items);
        setTotal(pageData.total);
        setTotalPages(pageData.totalPages);
        setPage(pageData.page);
      } catch {
        setBanner({ type: "error", text: "Network error while loading media library." });
      } finally {
        setLoading(false);
      }
    },
    [adminCache],
  );

  // Escape closes preview modals
  useEffect(() => {
    if (!detailAsset && !localPreview && !blockedDeleteTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDetailAsset(null);
        setLocalPreview(null);
        setBlockedDeleteTarget(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [detailAsset, localPreview, blockedDeleteTarget]);

  const handleSearchOrFilterChange = (next: {
    search?: string;
    category?: string;
    sort?: "newest" | "oldest" | "name";
    page?: number;
  }) => {
    const nextSearch = next.search !== undefined ? next.search : search;
    const nextCategory = next.category !== undefined ? next.category : categoryFilter;
    const nextSort = next.sort !== undefined ? next.sort : sortBy;
    const nextPage = next.page !== undefined ? next.page : 1;

    setSearch(nextSearch);
    setCategoryFilter(nextCategory);
    setSortBy(nextSort);
    setPage(nextPage);

    if (viewSource === "cloudinary") {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = null;
      }
      const queryOpts = {
        nextPage,
        nextSearch,
        nextCategory,
        nextSort,
      };
      if (next.search !== undefined) {
        searchDebounceRef.current = setTimeout(() => {
          void fetchMediaPage(queryOpts);
        }, 280);
      } else {
        void fetchMediaPage(queryOpts);
      }
    }
  };

  const handleSyncFromCloudinary = async () => {
    setSyncing(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/media/sync", { method: "POST" });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
      } | null;
      if (!res.ok || !json?.ok) {
        setBanner({
          type: "error",
          text: json?.message || "Failed to sync assets from Cloudinary.",
        });
        return;
      }
      setBanner({
        type: "success",
        text: json.message || "Synced Cloudinary media assets.",
      });
      adminCache?.invalidateMediaCache();
      await fetchMediaPage(
        {
          nextPage: 1,
          nextSearch: search,
          nextCategory: categoryFilter,
          nextSort: sortBy,
        },
        true,
      );
      router.refresh();
    } catch {
      setBanner({ type: "error", text: "Network error during Cloudinary sync." });
    } finally {
      setSyncing(false);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(url);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === url ? null : prev));
      }, 2200);
    } catch {
      setBanner({
        type: "error",
        text: "Clipboard access was blocked by the browser. Open asset details to copy the URL manually.",
      });
    }
  };

  const handleRequestDelete = (asset: MediaAssetRecord) => {
    if (asset.usageCount > 0) {
      setBlockedDeleteTarget(asset);
      return;
    }
    setDeleteTarget(asset);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/media/${targetId}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        code?: string;
      } | null;

      if (!res.ok || !json?.ok) {
        setBanner({
          type: "error",
          text: json?.message || "Failed to delete media asset.",
        });
        setDeleteTarget(null);
        await fetchMediaPage({
          nextPage: page,
          nextSearch: search,
          nextCategory: categoryFilter,
          nextSort: sortBy,
        });
        return;
      }

      setBanner({
        type: "success",
        text: json.message || "Media asset deleted.",
      });
      setDeleteTarget(null);
      if (detailAsset?.id === targetId) {
        setDetailAsset(null);
      }
      adminCache?.invalidateMediaCache();
      await fetchMediaPage(
        {
          nextPage: items.length === 1 && page > 1 ? page - 1 : page,
          nextSearch: search,
          nextCategory: categoryFilter,
          nextSort: sortBy,
        },
        true,
      );
      router.refresh();
    } catch {
      setBanner({ type: "error", text: "Network error while deleting media asset." });
    } finally {
      setDeleting(false);
    }
  };

  const filteredLocalAssets = localAssets.filter((a) => {
    if (categoryFilter !== "all" && a.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return a.filename.toLowerCase().includes(q) || a.url.toLowerCase().includes(q);
    }
    return true;
  });

  const sortedLocalAssets =
    sortBy === "name"
      ? [...filteredLocalAssets].sort((a, b) => a.filename.localeCompare(b.filename))
      : sortBy === "oldest"
        ? [...filteredLocalAssets].reverse()
        : filteredLocalAssets;

  const localCategories = Array.from(new Set(localAssets.map((a) => a.category)));

  return (
    <div className="space-y-6">
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      {/* Cloudinary Configuration Status Alert */}
      {!cloudinaryConfigured ? (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Cloudinary Credentials Not Configured</p>
              <p className="text-xs leading-relaxed text-amber-900">
                Direct image uploads require server environment variables:{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                  {cloudinaryMissing.join(", ")}
                </code>
                . Configure them in <code className="font-mono">.env.local</code> (or Hostinger
                Environment Variables) and restart the server. Existing local assets under{" "}
                <code className="font-mono">/public/images</code> continue working normally.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>
              Connected to Cloudinary cloud{" "}
              <strong className="font-semibold">{cloudinaryCloudName}</strong> · Root folder:{" "}
              <code className="rounded bg-white px-1.5 py-0.5 border border-emerald-200">
                canbroad/
              </code>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUploaderVisible((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-red-dark"
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
              {uploaderVisible ? "Hide Uploader" : "Upload Images"}
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncFromCloudinary()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60"
            >
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Sync from Cloudinary
            </button>
          </div>
        </div>
      )}

      {/* Multi-file Uploader */}
      {uploaderVisible && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="!text-base !font-semibold text-navy-deep">
                Upload New Media to Cloudinary
              </h2>
              <p className="text-xs text-muted">
                Uploaded images are stored persistently on Cloudinary and can be reused across all
                CMS modules.
              </p>
            </div>
          </div>
          <MediaUploader
            multiple
            allowCategorySelect
            category={categoryFilter !== "all" && MEDIA_CATEGORIES.includes(categoryFilter as never) ? (categoryFilter as (typeof MEDIA_CATEGORIES)[number]) : "general"}
            idPrefix="media-library-uploader"
            onUploadComplete={(_last, batch) => {
              const count = batch?.length ?? 1;
              setBanner({
                type: "success",
                text: `Uploaded ${count} image${count === 1 ? "" : "s"} to Cloudinary Media Library.`,
              });
              adminCache?.invalidateMediaCache();
              void fetchMediaPage(
                {
                  nextPage: 1,
                  nextSearch: search,
                  nextCategory: categoryFilter,
                  nextSort: sortBy,
                },
                true,
              );
            }}
          />
        </section>
      )}

      {/* Source Tabs + Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-line bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setViewSource("cloudinary")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
                viewSource === "cloudinary"
                  ? "bg-navy text-white shadow-xs"
                  : "border border-line bg-surface/60 text-body hover:bg-surface"
              }`}
            >
              <Cloud className="h-4 w-4" aria-hidden="true" />
              Cloudinary Media ({total})
            </button>
            <button
              type="button"
              onClick={() => setViewSource("local")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
                viewSource === "local"
                  ? "bg-navy text-white shadow-xs"
                  : "border border-line bg-surface/60 text-body hover:bg-surface"
              }`}
            >
              <HardDrive className="h-4 w-4" aria-hidden="true" />
              Local Project Assets ({localAssets.length})
            </button>
          </div>

          {viewSource === "cloudinary" && (
            <p className="text-xs text-muted">
              Showing {items.length} of {total} uploaded Cloudinary asset{total === 1 ? "" : "s"}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => handleSearchOrFilterChange({ search: e.target.value, page: 1 })}
              placeholder="Search by filename or public ID..."
              className="w-full rounded-xl border border-line bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-navy focus:bg-white"
            />
          </div>

          <select
            aria-label="Filter by media category"
            value={categoryFilter}
            onChange={(e) => handleSearchOrFilterChange({ category: e.target.value, page: 1 })}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
          >
            <option value="all">All Categories</option>
            {viewSource === "cloudinary"
              ? MEDIA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {MEDIA_CATEGORY_LABELS[cat]}
                  </option>
                ))
              : localCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
          </select>

          <select
            aria-label="Sort media assets"
            value={sortBy}
            onChange={(e) =>
              handleSearchOrFilterChange({
                sort: e.target.value as "newest" | "oldest" | "name",
                page: 1,
              })
            }
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="name">Sort: Filename A–Z</option>
          </select>
        </div>
      </div>

      {/* Cloudinary Grid */}
      {viewSource === "cloudinary" ? (
        <div className="space-y-4">
          {loading ? (
            <AdminMediaGridSkeleton count={8} />
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-12 text-center shadow-xs">
              <Cloud className="mx-auto h-10 w-10 text-muted/60" aria-hidden="true" />
              <h3 className="mt-3 !text-lg !font-semibold text-navy-deep">
                No Cloudinary Media Found
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                {search.trim() || categoryFilter !== "all"
                  ? "No uploaded assets match your current search or category filter."
                  : "Upload images using the dropzone above or click Sync from Cloudinary to import existing assets under canbroad/."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((asset) => {
                const isUsed = asset.usageCount > 0;
                const isCopied = copiedKey === asset.secureUrl;
                return (
                  <article
                    key={asset.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xs transition hover:border-navy/40 hover:shadow-card"
                  >
                    <div className="group relative aspect-[4/3] w-full overflow-hidden bg-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getOptimizedImageSrc(asset.secureUrl, "thumbnail")}
                        alt={asset.altText || asset.originalFilename}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-navy/90 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                          {MEDIA_CATEGORY_LABELS[asset.category] ?? asset.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${
                            isUsed
                              ? "bg-emerald-600 text-white"
                              : "bg-white/95 text-slate-700"
                          }`}
                        >
                          {isUsed ? `In Use (${asset.usageCount})` : "Unused"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDetailAsset(asset)}
                        aria-label={`Preview ${asset.originalFilename}`}
                        title="Preview full-size image & details"
                        className="absolute right-2.5 bottom-2.5 rounded-lg bg-navy-deep/85 p-2 text-white opacity-90 transition hover:bg-navy-deep"
                      >
                        <Expand className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                      <div>
                        <p
                          className="truncate text-sm font-semibold text-navy-deep"
                          title={asset.originalFilename}
                        >
                          {asset.originalFilename}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {asset.format.toUpperCase()}
                          {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
                          {asset.bytes ? ` · ${formatBytes(asset.bytes)}` : ""}
                        </p>
                        <p className="mt-1 truncate text-[11px] text-muted/80" title={asset.folder}>
                          {asset.folder}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-line pt-3">
                        <button
                          type="button"
                          onClick={() => void handleCopyUrl(asset.secureUrl)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                            isCopied
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                              : "border-line bg-white text-navy-deep hover:border-navy"
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Copy URL
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailAsset(asset)}
                            aria-label={`Details for ${asset.originalFilename}`}
                            title="View image details & usage"
                            className="rounded-lg border border-line bg-white p-1.5 text-muted hover:border-navy hover:text-navy"
                          >
                            <Info className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRequestDelete(asset)}
                            aria-label={
                              isUsed
                                ? `Cannot delete ${asset.originalFilename} while in use`
                                : `Delete ${asset.originalFilename}`
                            }
                            title={
                              isUsed
                                ? `Referenced by ${asset.usageCount} CMS record(s) — click to inspect`
                                : "Delete unused asset"
                            }
                            className={`rounded-lg border p-1.5 transition ${
                              isUsed
                                ? "border-line bg-surface text-muted/60 hover:border-amber-300 hover:text-amber-700"
                                : "border-line bg-white text-muted hover:border-brand-red hover:text-brand-red"
                            }`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 text-sm">
              <span className="text-xs text-muted">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading || page <= 1}
                  onClick={() => handleSearchOrFilterChange({ page: page - 1 })}
                  className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-xs font-medium text-navy-deep hover:bg-surface disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={loading || page >= totalPages}
                  onClick={() => handleSearchOrFilterChange({ page: page + 1 })}
                  className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-xs font-medium text-navy-deep hover:bg-surface disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Local Project Assets View (Read-only backward compatibility) */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sortedLocalAssets.map((asset) => {
            const isCopied = copiedKey === asset.url;
            return (
              <article
                key={asset.url}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xs"
              >
                <div className="group relative aspect-[4/3] w-full overflow-hidden bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.filename}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-medium text-navy-deep shadow-xs">
                    {asset.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLocalPreview(asset)}
                    aria-label={`Preview ${asset.filename}`}
                    className="absolute right-2.5 bottom-2.5 rounded-lg bg-navy-deep/85 p-2 text-white opacity-90 hover:bg-navy-deep"
                  >
                    <Expand className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4 space-y-2.5">
                  <div>
                    <p className="truncate text-sm font-semibold text-navy-deep">
                      {asset.filename}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">{asset.url}</p>
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-2.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(asset.url)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                        isCopied
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-line bg-white text-navy-deep hover:border-navy"
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy Path
                        </>
                      )}
                    </button>
                    <span className="text-[11px] text-muted">Static Asset</span>
                  </div>
                </div>
              </article>
            );
          })}
          {sortedLocalAssets.length === 0 && (
            <p className="col-span-full rounded-2xl border border-line bg-white py-10 text-center text-sm text-muted">
              No local assets match your search filter.
            </p>
          )}
        </div>
      )}

      {/* Full-size Preview & Details Modal (Cloudinary Asset) */}
      {detailAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${detailAsset.originalFilename}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/65 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div className="min-w-0">
                <h2 className="truncate !text-lg !font-semibold text-navy-deep">
                  {detailAsset.originalFilename}
                </h2>
                <p className="truncate text-xs text-muted">{detailAsset.cloudinaryPublicId}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailAsset(null)}
                aria-label="Close image details"
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid gap-6 overflow-y-auto p-6 lg:grid-cols-[1.2fr_1fr]">
              <div className="flex items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={detailAsset.secureUrl}
                  alt={detailAsset.altText || detailAsset.originalFilename}
                  className="max-h-[60vh] w-auto rounded-xl object-contain"
                />
              </div>

              <div className="space-y-4">
                <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-surface/50 p-4 text-xs">
                  <div>
                    <dt className="text-muted">Category</dt>
                    <dd className="mt-0.5 font-semibold text-navy-deep">
                      {MEDIA_CATEGORY_LABELS[detailAsset.category] ?? detailAsset.category}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Format</dt>
                    <dd className="mt-0.5 font-semibold text-navy-deep">
                      {detailAsset.format.toUpperCase()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Dimensions</dt>
                    <dd className="mt-0.5 font-semibold text-navy-deep">
                      {detailAsset.width && detailAsset.height
                        ? `${detailAsset.width} × ${detailAsset.height} px`
                        : "Unknown"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">File Size</dt>
                    <dd className="mt-0.5 font-semibold text-navy-deep">
                      {formatBytes(detailAsset.bytes)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted">Cloudinary Folder</dt>
                    <dd className="mt-0.5 font-mono text-[11px] text-navy-deep">
                      {detailAsset.folder}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted">Uploaded</dt>
                    <dd className="mt-0.5 text-navy-deep">
                      {new Date(detailAsset.createdAt).toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-navy-deep">
                    Cloudinary Secure URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={detailAsset.secureUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-body"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(detailAsset.secureUrl)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-navy bg-white px-3 py-2 text-xs font-semibold text-navy hover:bg-navy hover:text-white"
                    >
                      {copiedKey === detailAsset.secureUrl ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Usage / References */}
                <div className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-navy-deep">
                    <Link2 className="h-4 w-4 text-navy" aria-hidden="true" />
                    <span>CMS References ({detailAsset.usageCount})</span>
                  </div>
                  {detailAsset.references.length === 0 ? (
                    <p className="mt-2 text-xs text-muted">
                      This asset is not currently referenced by any page or content record.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-1.5">
                      {detailAsset.references.map((ref, idx) => (
                        <li
                          key={`${ref.entityType}-${ref.entityId}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg bg-surface px-2.5 py-1.5 text-xs"
                        >
                          <span className="truncate">
                            <strong className="text-navy">{ref.entityType}:</strong> {ref.label}
                          </span>
                          <Link
                            href={ref.editHref}
                            className="inline-flex shrink-0 items-center gap-1 font-medium text-brand-red hover:underline"
                          >
                            Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <a
                    href={detailAsset.secureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-navy hover:underline"
                  >
                    Open Full Image in New Tab
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleRequestDelete(detailAsset)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      detailAsset.usageCount > 0
                        ? "border border-amber-300 bg-amber-50 text-amber-900"
                        : "bg-brand-red text-white hover:bg-brand-red-dark"
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {detailAsset.usageCount > 0 ? "Deletion Protected (In Use)" : "Delete Asset"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Local Asset Preview Modal */}
      {localPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${localPreview.filename}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h2 className="!text-lg !font-semibold text-navy-deep">{localPreview.filename}</h2>
                <p className="text-xs text-muted">{localPreview.url}</p>
              </div>
              <button
                type="button"
                onClick={() => setLocalPreview(null)}
                aria-label="Close preview"
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex items-center justify-center bg-surface p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={localPreview.url}
                alt={localPreview.filename}
                className="max-h-[65vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Blocked Deletion Warning Modal */}
      {blockedDeleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Asset deletion prevented"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/55 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="!text-lg !font-semibold text-navy-deep">
                    Cannot Delete Referenced Image
                  </h2>
                  <p className="text-xs text-muted">{blockedDeleteTarget.originalFilename}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBlockedDeleteTarget(null)}
                aria-label="Close warning"
                className="rounded-lg p-1 text-muted hover:bg-surface"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-body">
              This image is currently referenced by{" "}
              <strong>{blockedDeleteTarget.usageCount}</strong> active or draft CMS record(s). To
              prevent broken images on the website, replace or remove it from the records below
              before deleting:
            </p>

            <ul className="mt-3 max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-line bg-surface p-3">
              {blockedDeleteTarget.references.map((ref, idx) => (
                <li
                  key={`${ref.entityType}-${ref.entityId}-${idx}`}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span>
                    <strong className="text-navy">{ref.entityType}:</strong> {ref.label}
                  </span>
                  <Link
                    href={ref.editHref}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-red hover:underline"
                  >
                    Edit <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setBlockedDeleteTarget(null)}
                className="rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safe Deletion Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.originalFilename ?? "image"}"?`}
        description="This permanently deletes the unused image from Cloudinary storage and removes its record from the CANBROAD Media Library. No content records reference this image."
        confirmLabel="Delete Permanently"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
