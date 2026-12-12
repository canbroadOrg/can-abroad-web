"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Cloud,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { MediaAssetItem } from "@/lib/media-library";
import { getOptimizedImageSrc, isCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  ALLOWED_MEDIA_MIME_TYPES,
  formatBytes,
  type MediaCategory,
} from "@/lib/media-constants";
import { useDirectMediaUpload } from "@/hooks/useDirectMediaUpload";
import type { UploadedMediaAsset } from "@/lib/media-upload-client";
import { useAdminClientCache } from "@/components/admin/AdminClientCache";
import { AdminMediaGridSkeleton } from "@/components/admin/AdminSkeletons";

const MediaUploader = dynamic(
  () => import("@/components/admin/MediaUploader").then((m) => m.MediaUploader),
  {
    loading: () => (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted">
        Loading uploader...
      </div>
    ),
  },
);

export interface MediaSelectionPatch {
  url: string;
  publicId: string | null;
}

interface MediaPickerProps {
  label?: string;
  value: string;
  altValue?: string;
  publicIdValue?: string | null;
  onChangeUrl: (nextUrl: string) => void;
  onChangeAlt?: (nextAlt: string) => void;
  onChangePublicId?: (nextPublicId: string | null) => void;
  onChangeMedia?: (next: MediaSelectionPatch) => void;
  onUploadStateChange?: (isUploading: boolean) => void;
  assets: MediaAssetItem[];
  category?: MediaCategory;
  required?: boolean;
  showAltInput?: boolean;
  error?: string;
  idPrefix?: string;
}

export function MediaPicker({
  label = "Image Path / URL",
  value,
  altValue = "",
  publicIdValue,
  onChangeUrl,
  onChangeAlt,
  onChangePublicId,
  onChangeMedia,
  onUploadStateChange,
  assets,
  category: mediaCategory = "general",
  required = false,
  showAltInput = true,
  error,
  idPrefix = "media",
}: MediaPickerProps) {
  const uniqueId = useId();
  const fileInputId = `${idPrefix}-${uniqueId}-direct-file`;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalUploadOpen, setModalUploadOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "cloudinary" | "local">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name">("newest");

  const adminCache = useAdminClientCache();
  const [sessionUploaded, setSessionUploaded] = useState<MediaAssetItem[]>([]);
  const [localLiveAssets, setLocalLiveAssets] = useState<MediaAssetItem[] | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [cleanupMsg, setCleanupMsg] = useState<string | null>(null);
  const [cleaningUp, setCleaningUp] = useState(false);

  useEffect(() => {
    adminCache?.seedPickerAssets(assets);
  }, [adminCache, assets]);

  const applySelection = useCallback(
    (nextUrl: string, nextPublicId: string | null) => {
      if (onChangeMedia) {
        onChangeMedia({ url: nextUrl, publicId: nextPublicId });
      } else {
        onChangeUrl(nextUrl);
        onChangePublicId?.(nextPublicId);
      }
    },
    [onChangeMedia, onChangePublicId, onChangeUrl],
  );

  const registerUploadedAsset = useCallback(
    (uploaded: UploadedMediaAsset) => {
      const asItem: MediaAssetItem = {
        url: uploaded.secureUrl,
        category: uploaded.category,
        filename: uploaded.originalFilename,
        source: "cloudinary",
        id: uploaded.id,
        publicId: uploaded.cloudinaryPublicId,
        format: uploaded.format,
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
        folder: uploaded.folder,
        createdAt: uploaded.createdAt,
        usageCount: 0,
      };
      setSessionUploaded((prev) => [asItem, ...prev.filter((p) => p.url !== asItem.url)]);
      adminCache?.registerUploadedPickerAsset(asItem);
      setCleanupMsg(null);
      applySelection(uploaded.secureUrl, uploaded.cloudinaryPublicId);
    },
    [adminCache, applySelection],
  );

  const {
    phase,
    progress,
    isUploading,
    errorMessage: uploadError,
    localPreviewUrl,
    lastUploadedAsset,
    setLastUploadedAsset,
    uploadFile,
    reset: resetUploadState,
  } = useDirectMediaUpload({
    category: mediaCategory,
    onSuccess: registerUploadedAsset,
  });

  useEffect(() => {
    onUploadStateChange?.(isUploading);
  }, [isUploading, onUploadStateChange]);

  const fetchLiveMediaLibrary = useCallback(
    async (force = false) => {
      if (adminCache) {
        if (!force && adminCache.pickerLoadedFromApi && adminCache.pickerAssets) {
          return;
        }
        setLoadingLive(true);
        try {
          await adminCache.fetchPickerAssets({ force, fallbackAssets: assets });
        } finally {
          setLoadingLive(false);
        }
        return;
      }

      setLoadingLive(true);
      try {
        const res = await fetch("/api/admin/media?includeLocal=1&pageSize=100&forPicker=1", {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          items?: {
            id: number;
            cloudinaryPublicId: string;
            secureUrl: string;
            originalFilename: string;
            format: string;
            width: number | null;
            height: number | null;
            bytes: number;
            folder: string;
            category: string;
            createdAt: string;
            usageCount: number;
          }[];
          localAssets?: MediaAssetItem[];
        } | null;

        if (res.ok && json?.ok) {
          const cloudItems: MediaAssetItem[] = (json.items ?? []).map((it) => ({
            url: it.secureUrl,
            category: it.category,
            filename: it.originalFilename,
            source: "cloudinary",
            id: it.id,
            publicId: it.cloudinaryPublicId,
            format: it.format,
            width: it.width,
            height: it.height,
            bytes: it.bytes,
            folder: it.folder,
            createdAt: it.createdAt,
            usageCount: it.usageCount,
          }));
          const locals = json.localAssets ?? assets.filter((a) => a.source !== "cloudinary");
          setLocalLiveAssets([...cloudItems, ...locals]);
        }
      } catch {
        // Fallback to server-passed assets prop
      } finally {
        setLoadingLive(false);
      }
    },
    [adminCache, assets],
  );

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  const combinedAssets = useMemo(() => {
    const base = adminCache?.pickerAssets ?? localLiveAssets ?? assets;
    const byUrl = new Map<string, MediaAssetItem>();
    for (const item of sessionUploaded) {
      byUrl.set(item.url, item);
    }
    for (const item of base) {
      if (!byUrl.has(item.url)) {
        byUrl.set(item.url, item);
      }
    }
    return Array.from(byUrl.values());
  }, [adminCache?.pickerAssets, assets, localLiveAssets, sessionUploaded]);

  const matchedCurrentAsset = useMemo(() => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    return combinedAssets.find((a) => a.url === trimmed) ?? null;
  }, [combinedAssets, value]);

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(combinedAssets.map((a) => a.category)))],
    [combinedAssets],
  );

  const filtered = useMemo(() => {
    const list = combinedAssets.filter((a) => {
      const srcType = a.source ?? (isCloudinaryUrl(a.url) ? "cloudinary" : "local");
      if (sourceFilter !== "all" && srcType !== sourceFilter) return false;
      if (folderFilter !== "all" && a.category !== folderFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          a.url.toLowerCase().includes(q) ||
          a.filename.toLowerCase().includes(q) ||
          (a.publicId ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === "name") {
      return [...list].sort((a, b) => a.filename.localeCompare(b.filename));
    }
    if (sortBy === "oldest") {
      return [...list].sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return ta - tb;
      });
    }
    return [...list].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (ta !== tb) return tb - ta;
      return (a.source === "cloudinary" ? -1 : 0) - (b.source === "cloudinary" ? -1 : 0);
    });
  }, [combinedAssets, folderFilter, search, sortBy, sourceFilter]);

  const triggerNativeFilePicker = () => {
    setCleanupMsg(null);
    fileInputRef.current?.click();
  };

  const handleNativeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void uploadFile(file);
  };

  const handleModalUploadedAsset = (uploaded: UploadedMediaAsset) => {
    registerUploadedAsset(uploaded);
    setLastUploadedAsset(uploaded);
    setModalUploadOpen(false);
    setModalOpen(false);
  };

  const handleClearImage = () => {
    resetUploadState();
    setCleanupMsg(null);
    applySelection("", null);
  };

  const handleDeleteOrphanUpload = async () => {
    if (!lastUploadedAsset) return;
    setCleaningUp(true);
    setCleanupMsg(null);
    try {
      const res = await fetch(`/api/admin/media/${lastUploadedAsset.id}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
      } | null;
      if (!res.ok || !json?.ok) {
        setCleanupMsg(json?.message || "Could not delete uploaded image.");
      } else {
        if (value.trim() === lastUploadedAsset.secureUrl) {
          applySelection("", null);
        }
        setSessionUploaded((prev) =>
          prev.filter((item) => item.url !== lastUploadedAsset.secureUrl),
        );
        adminCache?.removePickerAssetByUrl(lastUploadedAsset.secureUrl);
        setLastUploadedAsset(null);
        setCleanupMsg("Unused upload deleted cleanly from Cloudinary.");
      }
    } catch {
      setCleanupMsg("Network error while cleaning up unused upload.");
    } finally {
      setCleaningUp(false);
    }
  };

  const trimmedVal = value.trim();
  const canPreview =
    trimmedVal.startsWith("/") ||
    trimmedVal.startsWith("https://") ||
    trimmedVal.startsWith("http://");

  const activePreviewSrc =
    localPreviewUrl ?? (canPreview && trimmedVal ? getOptimizedImageSrc(trimmedVal, "thumbnail") : null);

  const isCurrentCloudinary = isCloudinaryUrl(trimmedVal);
  const currentBadgeLabel = isCurrentCloudinary
    ? "Cloudinary"
    : trimmedVal.startsWith("/images/")
      ? "Local Asset"
      : trimmedVal
        ? "External URL"
        : null;

  const uploadPhaseLabel =
    phase === "validating"
      ? "Validating image..."
      : phase === "authorizing"
        ? "Preparing upload..."
        : phase === "uploading"
          ? `Uploading ${progress}%`
          : phase === "verifying"
            ? "Verifying..."
            : "";

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface/35 p-4">
      {/* Hidden native file input for direct computer upload */}
      <input
        ref={fileInputRef}
        id={fileInputId}
        type="file"
        accept={ALLOWED_MEDIA_MIME_TYPES.join(",")}
        onChange={handleNativeFileChange}
        className="sr-only"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`${idPrefix}-url`}
              className="block text-sm font-medium text-navy-deep"
            >
              {label} {required && <span className="text-brand-red">*</span>}
            </label>
            {currentBadgeLabel && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isCurrentCloudinary
                    ? "border border-sky-200 bg-sky-50 text-sky-800"
                    : "border border-line bg-white text-navy"
                }`}
              >
                {isCurrentCloudinary && <Cloud className="h-3 w-3" aria-hidden="true" />}
                {currentBadgeLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isUploading}
              onClick={triggerNativeFilePicker}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-red-dark disabled:opacity-60"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
              )}
              {isUploading
                ? uploadPhaseLabel
                : trimmedVal
                  ? "Replace Image"
                  : "Upload Image"}
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => {
                setModalUploadOpen(false);
                setModalOpen(true);
                void fetchLiveMediaLibrary();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy bg-white px-3.5 py-2 text-xs font-semibold text-navy transition hover:bg-navy hover:text-white disabled:opacity-50"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              Choose from Media Library
            </button>

            {trimmedVal && !isUploading && (
              <button
                type="button"
                onClick={handleClearImage}
                className="inline-flex items-center gap-1 rounded-xl border border-line bg-white px-3 py-2 text-xs font-medium text-muted transition hover:border-brand-red hover:text-brand-red"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>

          <input
            id={`${idPrefix}-url`}
            type="text"
            value={value}
            onChange={(e) => {
              applySelection(e.target.value, null);
            }}
            placeholder="/images/... or https://res.cloudinary.com/..."
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
          />

          {(matchedCurrentAsset || publicIdValue) && (
            <p className="text-[11px] text-muted">
              {matchedCurrentAsset?.filename ? (
                <span className="font-medium text-navy-deep">{matchedCurrentAsset.filename}</span>
              ) : null}
              {matchedCurrentAsset?.width && matchedCurrentAsset?.height
                ? ` · ${matchedCurrentAsset.width}×${matchedCurrentAsset.height} px`
                : ""}
              {matchedCurrentAsset?.bytes ? ` · ${formatBytes(matchedCurrentAsset.bytes)}` : ""}
              {publicIdValue ? ` · ID: ${publicIdValue}` : ""}
            </p>
          )}

          {uploadError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-brand-red/30 bg-brand-red/5 px-3 py-2 text-xs text-brand-red-dark"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{uploadError}</span>
            </div>
          )}

          {error && <p className="text-xs text-brand-red">{error}</p>}

          {showAltInput && onChangeAlt && (
            <div className="pt-0.5">
              <label
                htmlFor={`${idPrefix}-alt`}
                className="mb-1 block text-xs font-medium text-muted"
              >
                Image Alt Text
              </label>
              <input
                id={`${idPrefix}-alt`}
                type="text"
                value={altValue}
                onChange={(e) => onChangeAlt(e.target.value)}
                placeholder="Accessible description of the image"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
              />
            </div>
          )}
        </div>

        {/* Clickable Preview Box — opens native file picker directly */}
        <button
          type="button"
          disabled={isUploading}
          onClick={triggerNativeFilePicker}
          title={trimmedVal ? "Click to replace image from your computer" : "Click to upload image from your computer"}
          className="group relative flex h-28 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white text-left transition hover:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30 disabled:cursor-wait"
        >
          {activePreviewSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activePreviewSrc}
              alt={altValue || "Selected image preview"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-xs text-muted">
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
              <span>Click to Upload</span>
            </div>
          )}

          {isUploading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-ink/70 px-2 text-center text-white">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span className="mt-1 text-[11px] font-medium">{uploadPhaseLabel}</span>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-navy-ink/55 opacity-0 transition group-hover:opacity-100">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-[11px] font-semibold text-navy-deep shadow-xs">
                <UploadCloud className="h-3 w-3" aria-hidden="true" />
                {trimmedVal ? "Replace" : "Upload"}
              </span>
            </div>
          )}
        </button>
      </div>

      {/* Recent session upload notice & safe orphan cleanup */}
      {(lastUploadedAsset || cleanupMsg) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
          {lastUploadedAsset ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>
                  Uploaded <strong>{lastUploadedAsset.originalFilename}</strong>. Click Save on this
                  record to publish it.
                </span>
              </span>
              <button
                type="button"
                disabled={cleaningUp}
                onClick={() => void handleDeleteOrphanUpload()}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-medium text-brand-red-dark hover:bg-brand-red/5 disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                {cleaningUp ? "Removing..." : "Discard Upload"}
              </button>
            </>
          ) : (
            <span>{cleanupMsg}</span>
          )}
        </div>
      )}

      {/* Optional Media Library Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select media asset"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/60 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
              <div>
                <h3 className="!text-lg !font-semibold text-navy-deep">Media Asset Library</h3>
                <p className="text-xs text-muted">
                  Reuse previously uploaded Cloudinary media or existing project assets under
                  /public/images.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalUploadOpen((u) => !u)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    modalUploadOpen
                      ? "bg-navy text-white"
                      : "bg-brand-red text-white hover:bg-brand-red-dark"
                  }`}
                >
                  <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  {modalUploadOpen ? "Back to Library" : "Upload New"}
                </button>
                <button
                  type="button"
                  onClick={() => void fetchLiveMediaLibrary(true)}
                  disabled={loadingLive}
                  title="Refresh media list"
                  aria-label="Refresh media list"
                  className="rounded-lg border border-line p-1.5 text-muted hover:bg-surface hover:text-navy"
                >
                  {loadingLive ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close media library"
                  className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy-deep"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {modalUploadOpen ? (
              <div className="overflow-y-auto p-6">
                <MediaUploader
                  category={mediaCategory}
                  allowCategorySelect
                  hasExistingImage={Boolean(trimmedVal)}
                  idPrefix={`${idPrefix}-modal-uploader`}
                  onUploadComplete={(asset) => handleModalUploadedAsset(asset)}
                />
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2.5 border-b border-line bg-surface px-6 py-3">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search filenames or public IDs..."
                      className="w-full rounded-xl border border-line bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-navy"
                    />
                  </div>

                  <select
                    aria-label="Filter by source"
                    value={sourceFilter}
                    onChange={(e) =>
                      setSourceFilter(e.target.value as "all" | "cloudinary" | "local")
                    }
                    className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
                  >
                    <option value="all">All Sources</option>
                    <option value="cloudinary">Cloudinary Uploads</option>
                    <option value="local">Local Assets</option>
                  </select>

                  <select
                    aria-label="Filter by folder category"
                    value={folderFilter}
                    onChange={(e) => setFolderFilter(e.target.value)}
                    className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c === "all" ? "All Folders" : c}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort media"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "newest" | "oldest" | "name")}
                    className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="name">Filename A–Z</option>
                  </select>
                </div>

                {loadingLive && filtered.length === 0 ? (
                  <div className="overflow-y-auto p-6">
                    <AdminMediaGridSkeleton count={8} />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 overflow-y-auto p-6 sm:grid-cols-3 md:grid-cols-4">
                    {filtered.map((asset) => {
                      const selected = asset.url === trimmedVal;
                      const isCloud =
                        asset.source === "cloudinary" || isCloudinaryUrl(asset.url);
                      return (
                        <button
                          key={`${asset.source ?? "asset"}-${asset.url}`}
                          type="button"
                          onClick={() => {
                            resetUploadState();
                            setCleanupMsg(null);
                            applySelection(asset.url, asset.publicId ?? null);
                            setModalOpen(false);
                          }}
                          className={`group flex flex-col overflow-hidden rounded-xl border text-left transition ${
                            selected
                              ? "border-navy bg-surface ring-2 ring-navy/30"
                              : "border-line bg-white hover:border-navy"
                          }`}
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getOptimizedImageSrc(asset.url, "thumbnail")}
                              alt={asset.filename}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <span
                              className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-xs ${
                                isCloud
                                  ? "bg-sky-600 text-white"
                                  : "bg-white/95 text-navy-deep"
                              }`}
                            >
                              {isCloud ? "Cloudinary" : "Local"}
                            </span>
                          </div>
                          <div className="p-2.5">
                            <p className="truncate text-xs font-medium text-navy-deep">
                              {asset.filename}
                            </p>
                            <p className="truncate text-[11px] text-muted">
                              {asset.category}
                              {asset.width && asset.height
                                ? ` · ${asset.width}×${asset.height}`
                                : ""}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                    {filtered.length === 0 && (
                      <p className="col-span-full py-10 text-center text-sm text-muted">
                        No images matched your search filter. Click &ldquo;Upload New&rdquo; above to
                        upload one to Cloudinary.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
