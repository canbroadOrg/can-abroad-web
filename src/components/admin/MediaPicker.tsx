"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Search, X } from "lucide-react";
import type { MediaAssetItem } from "@/lib/media-library";

interface MediaPickerProps {
  label?: string;
  value: string;
  altValue?: string;
  onChangeUrl: (nextUrl: string) => void;
  onChangeAlt?: (nextAlt: string) => void;
  assets: MediaAssetItem[];
  required?: boolean;
  showAltInput?: boolean;
  error?: string;
  idPrefix?: string;
}

export function MediaPicker({
  label = "Image Path / URL",
  value,
  altValue = "",
  onChangeUrl,
  onChangeAlt,
  assets,
  required = false,
  showAltInput = true,
  error,
  idPrefix = "media",
}: MediaPickerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  const categories = ["all", ...Array.from(new Set(assets.map((a) => a.category)))];
  const filtered = assets.filter((a) => {
    if (category !== "all" && a.category !== category) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return a.url.toLowerCase().includes(q) || a.filename.toLowerCase().includes(q);
    }
    return true;
  });

  const canPreview =
    value.trim().startsWith("/") ||
    value.trim().startsWith("https://") ||
    value.trim().startsWith("http://");

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-2">
          <label
            htmlFor={`${idPrefix}-url`}
            className="block text-sm font-medium text-navy-deep"
          >
            {label} {required && <span className="text-brand-red">*</span>}
          </label>
          <div className="flex gap-2">
            <input
              id={`${idPrefix}-url`}
              type="text"
              value={value}
              onChange={(e) => onChangeUrl(e.target.value)}
              placeholder="/images/... or https://..."
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-navy bg-white px-3.5 py-2.5 text-sm font-medium text-navy transition hover:bg-navy hover:text-white"
            >
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              Browse
            </button>
          </div>
          {error && <p className="text-xs text-brand-red">{error}</p>}

          {showAltInput && onChangeAlt && (
            <div className="pt-1">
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

        <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-line bg-surface flex items-center justify-center">
          {canPreview && value.trim() ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value.trim()}
              alt={altValue || "Selected image preview"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-xs text-muted">
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
              <span>Preview</span>
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select media asset"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/60 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="!text-lg !font-semibold text-navy-deep">Media Asset Library</h3>
                <p className="text-xs text-muted">
                  Choose an existing image in /public/images or paste a verified https:// URL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close media library"
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy-deep"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-6 py-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search filenames..."
                  className="w-full rounded-xl border border-line bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-navy"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === "all" ? "All Folders" : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4 overflow-y-auto p-6 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((asset) => {
                const selected = asset.url === value.trim();
                return (
                  <button
                    key={asset.url}
                    type="button"
                    onClick={() => {
                      onChangeUrl(asset.url);
                      setModalOpen(false);
                    }}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition ${
                      selected
                        ? "border-navy ring-2 ring-navy/30 bg-surface"
                        : "border-line bg-white hover:border-navy"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={asset.url}
                        alt={asset.filename}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2.5">
                      <p className="truncate text-xs font-medium text-navy-deep">
                        {asset.filename}
                      </p>
                      <p className="truncate text-[11px] text-muted">{asset.category}</p>
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="col-span-full py-8 text-center text-sm text-muted">
                  No images matched your search filter.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
