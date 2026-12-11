"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import type { Service, ServiceHighlight } from "@/types";
import type { MediaAssetItem } from "@/lib/media-library";
import { slugify } from "@/lib/admin-validation";
import {
  deleteServiceAction,
  deleteServiceHighlightAction,
  moveServiceHighlightAction,
  moveServiceOrderAction,
  saveServiceAction,
  saveServiceHighlightAction,
  toggleServiceActiveAction,
} from "@/app/admin/actions/services";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";

interface ServicesManagerProps {
  initialServices: Service[];
  mediaAssets: MediaAssetItem[];
}

export function ServicesManager({ initialServices, mediaAssets }: ServicesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(initialServices[0]?.id ?? null);
  const [deleteSvcTarget, setDeleteSvcTarget] = useState<Service | null>(null);
  const [deleteHlTarget, setDeleteHlTarget] = useState<{
    serviceId: number;
    hl: ServiceHighlight;
  } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [newHighlightMap, setNewHighlightMap] = useState<Record<number, string>>({});
  const [editHighlightMap, setEditHighlightMap] = useState<Record<number, string>>({});

  const [formState, setFormState] = useState({
    id: undefined as number | undefined,
    title: "",
    shortTitle: "",
    slug: "",
    description: "",
    imageUrl: "",
    imageAlt: "",
    imagePublicId: null as string | null,
    seoTitle: "",
    seoDescription: "",
    displayOrder: initialServices.length + 1,
    isActive: true,
  });

  const openCreate = () => {
    setFormState({
      id: undefined,
      title: "",
      shortTitle: "",
      slug: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      imagePublicId: null,
      seoTitle: "",
      seoDescription: "",
      displayOrder: initialServices.length + 1,
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (svc: Service) => {
    setFormState({
      id: svc.id,
      title: svc.title,
      shortTitle: svc.shortTitle,
      slug: svc.slug,
      description: svc.description,
      imageUrl: svc.image.src,
      imageAlt: svc.image.alt,
      imagePublicId: svc.image.publicId ?? null,
      seoTitle: svc.seoTitle ?? "",
      seoDescription: svc.seoDescription ?? "",
      displayOrder: svc.displayOrder ?? 1,
      isActive: svc.isActive ?? true,
    });
    setFormOpen(true);
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveServiceAction(formState);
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

      <div className="mb-5 flex items-center justify-between rounded-2xl border border-line bg-white p-4 shadow-xs">
        <p className="text-sm text-muted">
          Managing {initialServices.length} consultancy services and their service detail highlights.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Service
        </button>
      </div>

      <div className="space-y-4">
        {initialServices.map((svc, idx) => {
          const svcId = svc.id!;
          const isExpanded = expandedId === svcId;
          const highlights = svc.highlights ?? [];

          return (
            <div
              key={svcId}
              className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={svc.image.src}
                      alt={svc.image.alt}
                      className="h-full w-full object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-muted">#{svc.displayOrder}</span>
                      <h2 className="!text-lg !font-semibold text-navy-deep">{svc.title}</h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          svc.isActive
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {svc.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      Short: {svc.shortTitle} · /services/{svc.slug} · {highlights.length} highlights
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isPending || idx === 0}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await moveServiceOrderAction(svcId, "up");
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) router.refresh();
                      })
                    }
                    aria-label={`Move ${svc.title} up`}
                    className="rounded-lg border border-line p-1.5 text-muted hover:text-navy disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending || idx === initialServices.length - 1}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await moveServiceOrderAction(svcId, "down");
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) router.refresh();
                      })
                    }
                    aria-label={`Move ${svc.title} down`}
                    className="rounded-lg border border-line p-1.5 text-muted hover:text-navy disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await toggleServiceActiveAction(svcId);
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) router.refresh();
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-body hover:border-navy"
                  >
                    {svc.isActive ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Deactivate
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Activate
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(svc)}
                    className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : svcId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-navy-deep hover:border-navy"
                  >
                    Highlights ({highlights.length})
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteSvcTarget(svc)}
                    aria-label={`Delete ${svc.title}`}
                    className="rounded-lg border border-line p-1.5 text-muted hover:border-brand-red hover:text-brand-red"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Service Highlights Drawer */}
              {isExpanded && (
                <div className="border-t border-line bg-surface/60 p-5 space-y-3">
                  <p className="text-xs font-semibold tracking-wider text-navy uppercase">
                    &ldquo;What This Support Covers&rdquo; Highlights
                  </p>
                  {highlights.map((hl, hIdx) => {
                    const hlId = hl.id!;
                    const val = editHighlightMap[hlId] ?? hl.text;
                    return (
                      <div key={hlId} className="flex flex-wrap items-center gap-2">
                        <span className="w-6 text-xs font-medium text-muted">#{hIdx + 1}</span>
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            setEditHighlightMap((p) => ({ ...p, [hlId]: e.target.value }))
                          }
                          className="min-w-[240px] flex-1 rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-navy"
                        />
                        <button
                          type="button"
                          disabled={isPending || hIdx === 0}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await moveServiceHighlightAction(svcId, hlId, "up");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          aria-label="Move highlight up"
                          className="rounded-lg border border-line bg-white p-2 text-muted hover:text-navy disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending || hIdx === highlights.length - 1}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await moveServiceHighlightAction(svcId, hlId, "down");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          aria-label="Move highlight down"
                          className="rounded-lg border border-line bg-white p-2 text-muted hover:text-navy disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await saveServiceHighlightAction({
                                serviceId: svcId,
                                highlightId: hlId,
                                text: val,
                              });
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-2 text-xs font-medium text-white hover:bg-navy-deep"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteHlTarget({ serviceId: svcId, hl })}
                          aria-label="Delete highlight"
                          className="rounded-lg border border-line bg-white p-2 text-muted hover:border-brand-red hover:text-brand-red"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}

                  {/* Add highlight */}
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <input
                      type="text"
                      value={newHighlightMap[svcId] ?? ""}
                      onChange={(e) =>
                        setNewHighlightMap((p) => ({ ...p, [svcId]: e.target.value }))
                      }
                      placeholder="Add new highlight bullet..."
                      className="min-w-[240px] flex-1 rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-navy"
                    />
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          const text = newHighlightMap[svcId] ?? "";
                          const res = await saveServiceHighlightAction({
                            serviceId: svcId,
                            text,
                          });
                          setBanner({ type: res.ok ? "success" : "error", text: res.message });
                          if (res.ok) {
                            setNewHighlightMap((p) => ({ ...p, [svcId]: "" }));
                            router.refresh();
                          }
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-brand-red px-4 py-2 text-xs font-medium text-white hover:bg-brand-red-dark"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Highlight
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Service Modal */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit service"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {formState.id ? `Edit Service: ${formState.title}` : "Add New Service"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-4 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Service Title <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormState((p) => ({
                        ...p,
                        title: val,
                        slug: p.id ? p.slug : slugify(val),
                        shortTitle: p.id ? p.shortTitle : val,
                      }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Short Title <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.shortTitle}
                    onChange={(e) => setFormState((p) => ({ ...p, shortTitle: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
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
                  Description <span className="text-brand-red">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={formState.description}
                  onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <MediaPicker
                key={formState.id ?? "svc-new"}
                label="Service Illustration / Image"
                category="services"
                value={formState.imageUrl}
                altValue={formState.imageAlt}
                publicIdValue={formState.imagePublicId}
                assets={mediaAssets}
                required
                idPrefix="svc-modal"
                onChangeUrl={(url) => setFormState((p) => ({ ...p, imageUrl: url }))}
                onChangeAlt={(alt) => setFormState((p) => ({ ...p, imageAlt: alt }))}
                onChangePublicId={(pid) => setFormState((p) => ({ ...p, imagePublicId: pid }))}
                onChangeMedia={({ url, publicId }) =>
                  setFormState((p) => ({ ...p, imageUrl: url, imagePublicId: publicId }))
                }
              />

              <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">SEO Title</label>
                  <input
                    type="text"
                    value={formState.seoTitle}
                    onChange={(e) => setFormState((p) => ({ ...p, seoTitle: e.target.value }))}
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
                    onChange={(e) => setFormState((p) => ({ ...p, seoDescription: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-navy-deep">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) => setFormState((p) => ({ ...p, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-line"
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
                  {isPending ? "Saving..." : "Save Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteSvcTarget)}
        title={`Delete ${deleteSvcTarget?.title ?? "service"}?`}
        description="This permanently removes the service and its highlights from the website."
        busy={isPending}
        onConfirm={() => {
          if (!deleteSvcTarget?.id) return;
          const id = deleteSvcTarget.id;
          startTransition(async () => {
            const res = await deleteServiceAction(id);
            setBanner({ type: res.ok ? "success" : "error", text: res.message });
            setDeleteSvcTarget(null);
            if (res.ok) router.refresh();
          });
        }}
        onCancel={() => setDeleteSvcTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteHlTarget)}
        title="Delete highlight?"
        description={`Remove "${deleteHlTarget?.hl.text}"?`}
        busy={isPending}
        onConfirm={() => {
          if (!deleteHlTarget?.hl.id) return;
          const { serviceId, hl } = deleteHlTarget;
          startTransition(async () => {
            const res = await deleteServiceHighlightAction(serviceId, hl.id!);
            setBanner({ type: res.ok ? "success" : "error", text: res.message });
            setDeleteHlTarget(null);
            if (res.ok) router.refresh();
          });
        }}
        onCancel={() => setDeleteHlTarget(null)}
      />
    </div>
  );
}
