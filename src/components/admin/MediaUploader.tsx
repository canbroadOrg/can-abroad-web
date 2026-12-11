"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  ALLOWED_MEDIA_MIME_TYPES,
  formatBytes,
  MEDIA_CATEGORIES,
  MEDIA_CATEGORY_LABELS,
  type MediaCategory,
} from "@/lib/media-constants";
import {
  uploadInspectedMediaFile,
  validateAndInspectMediaFile,
  type UploadedMediaAsset,
} from "@/lib/media-upload-client";

export type { UploadedMediaAsset };

type ItemStatus = "ready" | "authorizing" | "uploading" | "verifying" | "success" | "error";

interface QueuedUploadItem {
  localId: string;
  file: File;
  previewUrl: string;
  width: number | null;
  height: number | null;
  headerBase64: string;
  status: ItemStatus;
  progress: number;
  errorMessage?: string;
  uploadedAsset?: UploadedMediaAsset;
}

export interface MediaUploaderProps {
  category?: MediaCategory;
  allowCategorySelect?: boolean;
  multiple?: boolean;
  hasExistingImage?: boolean;
  onUploadComplete?: (asset: UploadedMediaAsset, allCompleted?: UploadedMediaAsset[]) => void;
  onError?: (message: string) => void;
  compact?: boolean;
  className?: string;
  idPrefix?: string;
}



export function MediaUploader({
  category = "general",
  allowCategorySelect = false,
  multiple = false,
  hasExistingImage = false,
  onUploadComplete,
  onError,
  compact = false,
  className = "",
  idPrefix,
}: MediaUploaderProps) {
  const generatedId = useId();
  const inputId = `${idPrefix ?? generatedId}-file-input`;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activePreviewsRef = useRef<Set<string>>(new Set());

  const [manualCategory, setManualCategory] = useState<{
    base: MediaCategory;
    selected: MediaCategory;
  } | null>(null);
  const selectedCategory =
    allowCategorySelect && manualCategory && manualCategory.base === category
      ? manualCategory.selected
      : category;
  const [items, setItems] = useState<QueuedUploadItem[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isUploadingBatch, setIsUploadingBatch] = useState(false);

  useEffect(() => {
    const previews = activePreviewsRef.current;
    return () => {
      for (const url of previews) {
        URL.revokeObjectURL(url);
      }
      previews.clear();
    };
  }, []);

  const updateItem = useCallback((localId: string, patch: Partial<QueuedUploadItem>) => {
    setItems((prev) => prev.map((it) => (it.localId === localId ? { ...it, ...patch } : it)));
  }, []);

  const removeItem = useCallback((localId: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.localId === localId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        activePreviewsRef.current.delete(target.previewUrl);
      }
      return prev.filter((i) => i.localId !== localId);
    });
  }, []);

  const clearAll = useCallback(() => {
    setItems((prev) => {
      for (const it of prev) {
        URL.revokeObjectURL(it.previewUrl);
        activePreviewsRef.current.delete(it.previewUrl);
      }
      return [];
    });
    setValidationError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const candidates = Array.from(fileList);
      if (candidates.length === 0) return;

      const listToProcess = multiple ? candidates : [candidates[0]];
      setValidationError(null);

      const accepted: QueuedUploadItem[] = [];
      const errors: string[] = [];

      for (const file of listToProcess) {
        const res = await validateAndInspectMediaFile(file);
        if (res.ok) {
          activePreviewsRef.current.add(res.data.previewUrl);
          accepted.push({
            localId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            file,
            previewUrl: res.data.previewUrl,
            width: res.data.width,
            height: res.data.height,
            headerBase64: res.data.headerBase64,
            status: "ready",
            progress: 0,
          });
        } else {
          errors.push(res.message);
        }
      }

      if (errors.length > 0) {
        const combinedErr = errors.join(" ");
        setValidationError(combinedErr);
        onError?.(combinedErr);
      }

      if (accepted.length > 0) {
        setItems((prev) => {
          if (!multiple) {
            for (const old of prev) {
              URL.revokeObjectURL(old.previewUrl);
              activePreviewsRef.current.delete(old.previewUrl);
            }
            return accepted;
          }
          return [...prev, ...accepted];
        });
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [multiple, onError],
  );

  const uploadSingleItem = useCallback(
    async (item: QueuedUploadItem): Promise<UploadedMediaAsset | null> => {
      try {
        const asset = await uploadInspectedMediaFile({
          file: item.file,
          category: selectedCategory,
          width: item.width,
          height: item.height,
          headerBase64: item.headerBase64,
          onPhase: (phase, progress) => {
            updateItem(item.localId, { status: phase, progress, errorMessage: undefined });
          },
        });

        updateItem(item.localId, {
          status: "success",
          progress: 100,
          uploadedAsset: asset,
        });

        return asset;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed.";
        updateItem(item.localId, {
          status: "error",
          progress: 0,
          errorMessage: msg,
        });
        onError?.(msg);
        return null;
      }
    },
    [onError, selectedCategory, updateItem],
  );

  const handleUploadPending = useCallback(async () => {
    const pending = items.filter((it) => it.status === "ready" || it.status === "error");
    if (pending.length === 0 || isUploadingBatch) return;

    setIsUploadingBatch(true);
    const completed: UploadedMediaAsset[] = [];

    try {
      for (const item of pending) {
        const asset = await uploadSingleItem(item);
        if (asset) {
          completed.push(asset);
        }
      }
      if (completed.length > 0) {
        onUploadComplete?.(completed[completed.length - 1], completed);
      }
    } finally {
      setIsUploadingBatch(false);
    }
  }, [isUploadingBatch, items, onUploadComplete, uploadSingleItem]);

  const readyCount = items.filter((it) => it.status === "ready" || it.status === "error").length;

  return (
    <div className={`space-y-3 ${className}`}>
      {allowCategorySelect && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface/60 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-navy-deep">
            <FolderOpen className="h-4 w-4 text-navy" aria-hidden="true" />
            <span className="font-medium">Target Cloudinary Folder:</span>
            <code className="rounded bg-white px-2 py-0.5 text-[11px] text-navy border border-line">
              canbroad/{selectedCategory}/
            </code>
          </div>
          <select
            aria-label="Upload folder category"
            value={selectedCategory}
            disabled={isUploadingBatch}
            onChange={(e) =>
              setManualCategory({
                base: category,
                selected: e.target.value as MediaCategory,
              })
            }
            className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy-deep outline-none focus:border-navy"
          >
            {MEDIA_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {MEDIA_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!dragActive) setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragActive(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragActive(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            void handleFilesSelected(e.dataTransfer.files);
          }
        }}
        className={`relative rounded-2xl border-2 border-dashed transition ${
          compact ? "p-4" : "p-6"
        } ${
          dragActive
            ? "border-navy bg-navy/5 ring-4 ring-navy/10"
            : "border-line bg-surface/50 hover:border-navy/50"
        }`}
      >
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept={ALLOWED_MEDIA_MIME_TYPES.join(",")}
          multiple={multiple}
          onChange={(e) => {
            if (e.target.files) {
              void handleFilesSelected(e.target.files);
            }
          }}
          className="sr-only"
        />

        <div className="flex flex-col items-center justify-center text-center">
          <span
            className={`flex items-center justify-center rounded-2xl bg-white text-navy shadow-xs border border-line ${
              compact ? "h-10 w-10" : "h-12 w-12"
            }`}
          >
            <UploadCloud className={compact ? "h-5 w-5" : "h-6 w-6"} aria-hidden="true" />
          </span>

          <p className="mt-2.5 text-sm font-medium text-navy-deep">
            {dragActive
              ? "Drop image here to prepare upload"
              : hasExistingImage
                ? "Drag & drop a replacement image, or click to select"
                : multiple
                  ? "Drag & drop images here, or click to browse"
                  : "Drag & drop an image here, or click to select"}
          </p>
          <p className="mt-1 text-xs text-muted">
            JPEG, PNG, WebP, or AVIF · Max 10 MB · Up to 8000 × 8000 px · Folder:{" "}
            <span className="font-medium text-navy">canbroad/{selectedCategory}</span>
          </p>

          <label
            htmlFor={inputId}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-navy bg-white px-4 py-2 text-xs font-semibold text-navy transition hover:bg-navy hover:text-white"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {multiple ? "Select Images" : items.length > 0 ? "Choose Different File" : "Select Image"}
          </label>
        </div>
      </div>

      {/* Client validation errors */}
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-brand-red/30 bg-brand-red/5 p-3 text-xs text-brand-red-dark"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{validationError}</span>
          <button
            type="button"
            onClick={() => setValidationError(null)}
            aria-label="Dismiss upload error"
            className="rounded p-0.5 hover:bg-brand-red/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Selected / Uploaded preview queue */}
      {items.length > 0 && (
        <div className="space-y-2.5 rounded-2xl border border-line bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
            <span className="text-xs font-semibold text-navy-deep">
              {items.length} file{items.length === 1 ? "" : "s"} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isUploadingBatch}
                onClick={clearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-muted hover:bg-surface hover:text-navy-deep disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Selection
              </button>
              {readyCount > 0 && (
                <button
                  type="button"
                  disabled={isUploadingBatch}
                  onClick={() => void handleUploadPending()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-red px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-red-dark disabled:opacity-60"
                >
                  {isUploadingBatch ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                      {hasExistingImage
                        ? "Upload & Replace Image"
                        : readyCount > 1
                          ? `Upload ${readyCount} Images`
                          : "Upload to Cloudinary"}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {items.map((item) => {
              const displaySrc = item.uploadedAsset?.secureUrl || item.previewUrl;
              const isBusy =
                item.status === "authorizing" ||
                item.status === "uploading" ||
                item.status === "verifying";

              return (
                <div
                  key={item.localId}
                  className="flex flex-col gap-3 rounded-xl border border-line bg-surface/50 p-3 sm:flex-row sm:items-center"
                >
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={displaySrc}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-navy-deep">
                        {item.uploadedAsset?.originalFilename || item.file.name}
                      </p>
                      <span className="text-[11px] text-muted">
                        {item.width && item.height ? `${item.width}×${item.height} px · ` : ""}
                        {formatBytes(item.uploadedAsset?.bytes ?? item.file.size)}
                      </span>
                    </div>

                    {/* Progress & Status */}
                    {isBusy && (
                      <div className="space-y-1">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white border border-line">
                          <div
                            className="h-full bg-navy transition-all duration-200"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                        <p className="text-[11px] font-medium text-navy">
                          {item.status === "authorizing" && "Requesting signed authorization..."}
                          {item.status === "uploading" && `Uploading to Cloudinary (${item.progress}%)...`}
                          {item.status === "verifying" && "Verifying asset metadata..."}
                        </p>
                      </div>
                    )}

                    {item.status === "ready" && (
                      <p className="text-[11px] text-muted">
                        Ready to upload into <code className="text-navy">canbroad/{selectedCategory}</code>
                      </p>
                    )}

                    {item.status === "success" && (
                      <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Uploaded successfully
                        {item.uploadedAsset?.cloudinaryPublicId
                          ? ` (${item.uploadedAsset.cloudinaryPublicId})`
                          : ""}
                      </p>
                    )}

                    {item.status === "error" && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="inline-flex items-center gap-1 text-xs text-brand-red-dark">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {item.errorMessage}
                        </p>
                        <button
                          type="button"
                          disabled={isUploadingBatch}
                          onClick={() => void uploadSingleItem(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-navy bg-white px-2 py-0.5 text-[11px] font-medium text-navy hover:bg-navy hover:text-white"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          Retry
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => removeItem(item.localId)}
                    aria-label={`Remove ${item.file.name}`}
                    title="Remove selected image"
                    className="self-end rounded-lg border border-line bg-white p-1.5 text-muted hover:border-brand-red hover:text-brand-red disabled:opacity-40 sm:self-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
