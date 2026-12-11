"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, Edit3, Eye, EyeOff, Plus, Search, Star, Trash2, X } from "lucide-react";
import type { Destination, PartnerUniversity } from "@/types";
import type { MediaAssetItem } from "@/lib/media-library";
import { slugify } from "@/lib/admin-validation";
import {
  deleteUniversityAction,
  saveUniversityAction,
  toggleUniversityFieldAction,
} from "@/app/admin/actions/universities";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";

interface UniversitiesManagerProps {
  initialItems: PartnerUniversity[];
  destinations: Destination[];
  mediaAssets: MediaAssetItem[];
}

export function UniversitiesManager({
  initialItems,
  destinations,
  mediaAssets,
}: UniversitiesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [destFilter, setDestFilter] = useState("all");
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PartnerUniversity | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [formState, setFormState] = useState({
    id: undefined as number | undefined,
    name: "",
    slug: "",
    destinationId: destinations[0]?.id ?? 1,
    city: "",
    websiteUrl: "",
    logoUrl: "",
    logoAlt: "",
    logoPublicId: null as string | null,
    description: "",
    isFeatured: false,
    isActive: true,
    displayOrder: initialItems.length + 1,
  });

  const openCreate = () => {
    setFormState({
      id: undefined,
      name: "",
      slug: "",
      destinationId: destinations[0]?.id ?? 1,
      city: "",
      websiteUrl: "",
      logoUrl: "",
      logoAlt: "",
      logoPublicId: null,
      description: "",
      isFeatured: false,
      isActive: true,
      displayOrder: initialItems.length + 1,
    });
    setFormOpen(true);
  };

  const openEdit = (uni: PartnerUniversity) => {
    setFormState({
      id: uni.id,
      name: uni.name,
      slug: uni.slug ?? slugify(uni.name),
      destinationId: uni.destinationId ?? destinations[0]?.id ?? 1,
      city: uni.city ?? "",
      websiteUrl: uni.websiteUrl ?? "",
      logoUrl: uni.logo?.src ?? "",
      logoAlt: uni.logo?.alt ?? "",
      logoPublicId: uni.logo?.publicId ?? null,
      description: uni.description ?? "",
      isFeatured: Boolean(uni.isFeatured),
      isActive: uni.isActive ?? true,
      displayOrder: uni.displayOrder ?? 1,
    });
    setFormOpen(true);
  };

  const filtered = initialItems.filter((u) => {
    if (destFilter !== "all" && String(u.destinationId) !== destFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        (u.city ?? "").toLowerCase().includes(q) ||
        u.country.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveUniversityAction(formState);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setFormOpen(false);
        router.refresh();
      }
    });
  };

  return (
    <div>
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search partner universities..."
              className="w-full rounded-xl border border-line bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-navy focus:bg-white"
            />
          </div>
          <select
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-navy-deep outline-none focus:border-navy"
          >
            <option value="all">All Countries</option>
            {destinations.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add University
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center shadow-xs">
          <Building2 className="mx-auto h-10 w-10 text-muted/60" aria-hidden="true" />
          <h2 className="mt-3 !text-lg !font-semibold text-navy-deep">
            No Partner Universities Listed
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            No partner university entries exist yet (no fabricated institutions were seeded). Add
            verified universities when ready and they will appear on /universities.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add First University
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">University</th>
                  <th className="px-4 py-3 font-medium">Destination &amp; City</th>
                  <th className="px-4 py-3 font-medium">Featured</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((uni) => {
                  const id = uni.id!;
                  return (
                    <tr key={id} className="hover:bg-surface/40">
                      <td className="px-4 py-3 text-xs font-semibold text-muted">
                        #{uni.displayOrder}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {uni.logo?.src ? (
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line bg-surface p-1">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={uni.logo.src}
                                alt={uni.logo.alt}
                                className="h-full w-full object-contain"
                              />
                            </div>
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-muted">
                              <Building2 className="h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-navy-deep">{uni.name}</p>
                            {uni.websiteUrl && (
                              <a
                                href={uni.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-navy hover:underline"
                              >
                                {uni.websiteUrl}
                              </a>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-body">
                        {uni.city ? `${uni.city}, ${uni.country}` : uni.country}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await toggleUniversityFieldAction(id, "is_featured");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            uni.isFeatured
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : "border-line bg-white text-muted"
                          }`}
                        >
                          <Star
                            className={`h-3 w-3 ${uni.isFeatured ? "fill-amber-400 text-amber-500" : ""}`}
                            aria-hidden="true"
                          />
                          {uni.isFeatured ? "Featured" : "Standard"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await toggleUniversityFieldAction(id, "is_active");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            uni.isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {uni.isActive ? (
                            <>
                              <Eye className="h-3 w-3" aria-hidden="true" /> Active
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" aria-hidden="true" /> Hidden
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(uni)}
                            className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(uni)}
                            aria-label={`Delete ${uni.name}`}
                            className="rounded-lg border border-line p-1.5 text-muted hover:border-brand-red hover:text-brand-red"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit university"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {formState.id ? `Edit University: ${formState.name}` : "Add Partner University"}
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
                    University Name <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormState((p) => ({
                        ...p,
                        name: val,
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
                  <input
                    type="text"
                    required
                    value={formState.slug}
                    onChange={(e) => setFormState((p) => ({ ...p, slug: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Destination <span className="text-brand-red">*</span>
                  </label>
                  <select
                    required
                    value={formState.destinationId}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, destinationId: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">City</label>
                  <input
                    type="text"
                    value={formState.city}
                    onChange={(e) => setFormState((p) => ({ ...p, city: e.target.value }))}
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
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Official Website URL
                </label>
                <input
                  type="url"
                  value={formState.websiteUrl}
                  onChange={(e) => setFormState((p) => ({ ...p, websiteUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  value={formState.description}
                  onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <MediaPicker
                key={formState.id ?? "uni-new"}
                label="University Logo Path / URL (Optional)"
                category="universities"
                value={formState.logoUrl}
                altValue={formState.logoAlt}
                publicIdValue={formState.logoPublicId}
                assets={mediaAssets}
                required={false}
                idPrefix="uni-modal"
                onChangeUrl={(url) => setFormState((p) => ({ ...p, logoUrl: url }))}
                onChangeAlt={(alt) => setFormState((p) => ({ ...p, logoAlt: alt }))}
                onChangePublicId={(pid) => setFormState((p) => ({ ...p, logoPublicId: pid }))}
                onChangeMedia={({ url, publicId }) =>
                  setFormState((p) => ({ ...p, logoUrl: url, logoPublicId: publicId }))
                }
              />

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm text-navy-deep">
                  <input
                    type="checkbox"
                    checked={formState.isFeatured}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, isFeatured: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-line"
                  />
                  <span>Featured Partner</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-navy-deep">
                  <input
                    type="checkbox"
                    checked={formState.isActive}
                    onChange={(e) => setFormState((p) => ({ ...p, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-line"
                  />
                  <span>Active on Website</span>
                </label>
              </div>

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
                  {isPending ? "Saving..." : "Save University"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? "university"}?`}
        description="This deletes the university entry. Courses linked to this university will retain their course record with the university reference cleared."
        busy={isPending}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          const id = deleteTarget.id;
          startTransition(async () => {
            const res = await deleteUniversityAction(id);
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
