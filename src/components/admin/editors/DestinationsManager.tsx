"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { AdminDestinationSummary } from "@/lib/queries/destinations";
import type { MediaAssetItem } from "@/lib/media-library";
import { slugify } from "@/lib/admin-validation";
import {
  deleteDestinationAction,
  moveDestinationOrderAction,
  saveDestinationAction,
  toggleDestinationActiveAction,
} from "@/app/admin/actions/destinations";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import {
  StatusBanner,
  useUnsavedChangesWarning,
  type AdminBannerMessage,
} from "@/components/admin/StatusBanner";

interface DestinationsManagerProps {
  initialItems: AdminDestinationSummary[];
  mediaAssets: MediaAssetItem[];
}

export function DestinationsManager({ initialItems, mediaAssets }: DestinationsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminDestinationSummary | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [formState, setFormState] = useState({
    id: undefined as number | undefined,
    name: "",
    slug: "",
    ctaLabel: "",
    summary: "",
    imageUrl: "",
    imageAlt: "",
    imagePublicId: null as string | null,
    capital: "",
    language: "",
    currency: "",
    articleTitle: "",
    seoTitle: "",
    seoDescription: "",
    displayOrder: initialItems.length + 1,
    isActive: true,
  });

  useUnsavedChangesWarning(dirty && formOpen);

  const openCreateModal = () => {
    setFormState({
      id: undefined,
      name: "",
      slug: "",
      ctaLabel: "",
      summary: "",
      imageUrl: "",
      imageAlt: "",
      imagePublicId: null,
      capital: "",
      language: "",
      currency: "",
      articleTitle: "",
      seoTitle: "",
      seoDescription: "",
      displayOrder: initialItems.length + 1,
      isActive: true,
    });
    setDirty(false);
    setFormOpen(true);
  };

  const openEditModal = (d: AdminDestinationSummary) => {
    setFormState({
      id: d.id,
      name: d.name,
      slug: d.slug,
      ctaLabel: d.ctaLabel,
      summary: d.summary,
      imageUrl: d.image.src,
      imageAlt: d.image.alt,
      imagePublicId: d.image.publicId ?? null,
      capital: d.facts.capital,
      language: d.facts.language,
      currency: d.facts.currency,
      articleTitle: d.article.title,
      seoTitle: d.seoTitle ?? "",
      seoDescription: d.seoDescription ?? "",
      displayOrder: d.displayOrder ?? 1,
      isActive: d.isActive ?? true,
    });
    setDirty(false);
    setFormOpen(true);
  };

  const filtered = useMemo(
    () =>
      initialItems.filter((d) => {
        if (statusFilter === "active" && !d.isActive) return false;
        if (statusFilter === "inactive" && d.isActive) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            d.name.toLowerCase().includes(q) ||
            d.slug.toLowerCase().includes(q) ||
            d.facts.capital.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [initialItems, search, statusFilter],
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveDestinationAction(formState);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setDirty(false);
        setFormOpen(false);
        router.refresh();
      }
    });
  };

  const handleToggle = (id: number) => {
    startTransition(async () => {
      const res = await toggleDestinationActiveAction(id);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const handleMove = (id: number, direction: "up" | "down") => {
    startTransition(async () => {
      const res = await moveDestinationOrderAction(id, direction);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget?.id) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await deleteDestinationAction(id);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      setDeleteTarget(null);
      if (res.ok) router.refresh();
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
              placeholder="Search destinations..."
              className="w-full rounded-xl border border-line bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-navy focus:bg-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
          >
            <option value="all">All Statuses ({initialItems.length})</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-red-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Destination
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Destination</th>
                <th className="px-4 py-3 font-medium">Facts</th>
                <th className="px-4 py-3 font-medium">Guide Sections</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((dest, idx) => (
                <tr key={dest.id} className="hover:bg-surface/40">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="w-6 text-xs font-semibold text-muted">
                        #{dest.displayOrder}
                      </span>
                      <button
                        type="button"
                        disabled={isPending || idx === 0}
                        onClick={() => dest.id && handleMove(dest.id, "up")}
                        aria-label={`Move ${dest.name} up`}
                        className="rounded p-1 text-muted hover:bg-surface hover:text-navy disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={isPending || idx === filtered.length - 1}
                        onClick={() => dest.id && handleMove(dest.id, "down")}
                        aria-label={`Move ${dest.name} down`}
                        className="rounded p-1 text-muted hover:bg-surface hover:text-navy disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={dest.image.src}
                          alt={dest.image.alt}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-medium text-navy-deep">{dest.name}</p>
                        <p className="text-xs text-muted">/destinations/{dest.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-body">
                    <p>{dest.facts.capital}</p>
                    <p className="text-muted">{dest.facts.currency}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/destinations/${dest.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy hover:text-white"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {dest.sectionCount} sections &amp; intake
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => dest.id && handleToggle(dest.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                        dest.isActive
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {dest.isActive ? (
                        <>
                          <Eye className="h-3 w-3" aria-hidden="true" /> Active
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" aria-hidden="true" /> Inactive
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(dest)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy-deep hover:border-navy hover:text-navy"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Quick Edit
                      </button>
                      <Link
                        href={`/admin/destinations/${dest.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                      >
                        Guide Editor
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(dest)}
                        aria-label={`Delete ${dest.name}`}
                        className="rounded-lg border border-line bg-white p-1.5 text-muted hover:border-brand-red hover:text-brand-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">
                    No destinations match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Quick Edit Modal */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={formState.id ? "Edit destination" : "Add destination"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {formState.id ? `Edit Destination: ${formState.name}` : "Add New Destination"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Country Name <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDirty(true);
                      setFormState((p) => ({
                        ...p,
                        name: val,
                        slug: p.id ? p.slug : slugify(val),
                        ctaLabel: p.id ? p.ctaLabel : val ? `Explore ${val}` : "",
                      }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    URL Slug <span className="text-brand-red">*</span>
                  </label>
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
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Capital <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.capital}
                    onChange={(e) => {
                      setDirty(true);
                      setFormState((p) => ({ ...p, capital: e.target.value }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Language(s) <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.language}
                    onChange={(e) => {
                      setDirty(true);
                      setFormState((p) => ({ ...p, language: e.target.value }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Currency <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.currency}
                    onChange={(e) => {
                      setDirty(true);
                      setFormState((p) => ({ ...p, currency: e.target.value }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Summary <span className="text-brand-red">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={formState.summary}
                  onChange={(e) => {
                    setDirty(true);
                    setFormState((p) => ({ ...p, summary: e.target.value }));
                  }}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Guide Article Heading <span className="text-brand-red">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formState.articleTitle}
                  onChange={(e) => {
                    setDirty(true);
                    setFormState((p) => ({ ...p, articleTitle: e.target.value }));
                  }}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <MediaPicker
                key={formState.id ?? "dest-new"}
                label="Destination Card Image"
                category="destinations"
                value={formState.imageUrl}
                altValue={formState.imageAlt}
                publicIdValue={formState.imagePublicId}
                assets={mediaAssets}
                required
                idPrefix="dest-modal"
                onChangeUrl={(url) => {
                  setDirty(true);
                  setFormState((p) => ({ ...p, imageUrl: url }));
                }}
                onChangeAlt={(alt) => {
                  setDirty(true);
                  setFormState((p) => ({ ...p, imageAlt: alt }));
                }}
                onChangePublicId={(pid) => {
                  setDirty(true);
                  setFormState((p) => ({ ...p, imagePublicId: pid }));
                }}
                onChangeMedia={({ url, publicId }) => {
                  setDirty(true);
                  setFormState((p) => ({ ...p, imageUrl: url, imagePublicId: publicId }));
                }}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    CTA Label
                  </label>
                  <input
                    type="text"
                    value={formState.ctaLabel}
                    onChange={(e) => {
                      setDirty(true);
                      setFormState((p) => ({ ...p, ctaLabel: e.target.value }));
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
                      setFormState((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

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
                    placeholder={`Study in ${formState.name || "..."}`}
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
                  checked={formState.isActive}
                  onChange={(e) => {
                    setDirty(true);
                    setFormState((p) => ({ ...p, isActive: e.target.checked }));
                  }}
                  className="h-4 w-4 rounded border-line text-navy"
                />
                <span>Active on public website</span>
              </label>

              <div className="flex justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body hover:bg-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-navy px-5 py-2 text-sm font-medium text-white hover:bg-navy-deep disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save Destination"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? "destination"}?`}
        description="This permanently removes the destination and all its guide sections and intake settings. Destinations referenced by universities or courses cannot be deleted."
        busy={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
