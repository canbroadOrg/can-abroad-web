"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Testimonial } from "@/types";
import type { MediaAssetItem } from "@/lib/media-library";
import { slugify } from "@/lib/admin-validation";
import {
  deleteTestimonialAction,
  moveTestimonialOrderAction,
  saveTestimonialAction,
  toggleTestimonialActiveAction,
} from "@/app/admin/actions/testimonials";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";

interface TestimonialsManagerProps {
  initialItems: Testimonial[];
  mediaAssets: MediaAssetItem[];
}

export function TestimonialsManager({ initialItems, mediaAssets }: TestimonialsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [formState, setFormState] = useState({
    id: undefined as number | undefined,
    studentName: "",
    slug: "",
    quote: "",
    destinationLabel: "",
    universityLabel: "",
    courseName: "",
    photoUrl: "",
    photoAlt: "",
    photoPublicId: null as string | null,
    photoPosition: "50% 25%",
    displayOrder: initialItems.length + 1,
    isActive: true,
  });

  const openCreate = () => {
    setFormState({
      id: undefined,
      studentName: "",
      slug: "",
      quote: "",
      destinationLabel: "",
      universityLabel: "",
      courseName: "",
      photoUrl: "",
      photoAlt: "",
      photoPublicId: null,
      photoPosition: "50% 25%",
      displayOrder: initialItems.length + 1,
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (t: Testimonial) => {
    setFormState({
      id: t.dbId,
      studentName: t.name,
      slug: t.id,
      quote: t.quote,
      destinationLabel: t.destinationLabel ?? "",
      universityLabel: t.universityLabel ?? "",
      courseName: t.courseName ?? "",
      photoUrl: t.photo.src,
      photoAlt: t.photo.alt,
      photoPublicId: t.photo.publicId ?? null,
      photoPosition: t.photoPosition ?? "50% 25%",
      displayOrder: t.displayOrder ?? 1,
      isActive: t.isActive ?? true,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveTestimonialAction(formState);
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
          Managing {initialItems.length} verified student testimonials shown on the homepage and /success-stories.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Testimonial
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {initialItems.map((t, idx) => {
          const dbId = t.dbId!;
          return (
            <article
              key={dbId}
              className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-xs"
            >
              <div className="flex items-start gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-line bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.photo.src}
                    alt={t.photo.alt}
                    className="h-full w-full object-cover"
                    style={{ objectPosition: t.photoPosition ?? "50% 25%" }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="!text-base !font-semibold text-navy-deep">
                      #{t.displayOrder} · {t.name}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        t.isActive
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {t.isActive ? "Active" : "Hidden"}
                    </span>
                  </div>
                  {(t.universityLabel || t.destinationLabel) && (
                    <p className="mt-0.5 text-xs font-medium text-navy">
                      {[t.universityLabel, t.destinationLabel].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-body">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isPending || idx === 0}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await moveTestimonialOrderAction(dbId, "up");
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) router.refresh();
                      })
                    }
                    aria-label="Move up"
                    className="rounded-lg border border-line p-1.5 text-muted hover:text-navy disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending || idx === initialItems.length - 1}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await moveTestimonialOrderAction(dbId, "down");
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) router.refresh();
                      })
                    }
                    aria-label="Move down"
                    className="rounded-lg border border-line p-1.5 text-muted hover:text-navy disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await toggleTestimonialActiveAction(dbId);
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) router.refresh();
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-body hover:border-navy"
                  >
                    {t.isActive ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Activate
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(t)}
                    aria-label={`Delete ${t.name}`}
                    className="rounded-lg border border-line p-1.5 text-muted hover:border-brand-red hover:text-brand-red"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit testimonial"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {formState.id ? `Edit Testimonial: ${formState.studentName}` : "Add Testimonial"}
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
                    Student Name <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.studentName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormState((p) => ({
                        ...p,
                        studentName: val,
                        slug: p.id ? p.slug : slugify(val),
                        photoAlt: p.id ? p.photoAlt : val ? `Portrait of student ${val}` : "",
                      }));
                    }}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Identifier Slug <span className="text-brand-red">*</span>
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

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Quote <span className="text-brand-red">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={formState.quote}
                  onChange={(e) => setFormState((p) => ({ ...p, quote: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Verified Destination (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.destinationLabel}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, destinationLabel: e.target.value }))
                    }
                    placeholder="Leave blank if not verified"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Verified University (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.universityLabel}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, universityLabel: e.target.value }))
                    }
                    placeholder="Leave blank if not verified"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Course / Program (Optional)
                </label>
                <input
                  type="text"
                  value={formState.courseName}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, courseName: e.target.value }))
                  }
                  placeholder="e.g. MSc Data Science"
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <MediaPicker
                key={formState.id ?? "test-new"}
                label="Student Portrait"
                category="testimonials"
                value={formState.photoUrl}
                altValue={formState.photoAlt}
                publicIdValue={formState.photoPublicId}
                assets={mediaAssets}
                required
                idPrefix="test-modal"
                onChangeUrl={(url) => setFormState((p) => ({ ...p, photoUrl: url }))}
                onChangeAlt={(alt) => setFormState((p) => ({ ...p, photoAlt: alt }))}
                onChangePublicId={(pid) => setFormState((p) => ({ ...p, photoPublicId: pid }))}
                onChangeMedia={({ url, publicId }) =>
                  setFormState((p) => ({ ...p, photoUrl: url, photoPublicId: publicId }))
                }
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    CSS Image Position (Face Framing)
                  </label>
                  <select
                    value={formState.photoPosition}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, photoPosition: e.target.value }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  >
                    <option value="50% 20%">Upper Focus (50% 20%)</option>
                    <option value="50% 25%">Portrait Top (50% 25%)</option>
                    <option value="50% 35%">Upper Center (50% 35%)</option>
                    <option value="50% 50%">Center (50% 50%)</option>
                  </select>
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
                  {isPending ? "Saving..." : "Save Testimonial"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete testimonial from ${deleteTarget?.name ?? "student"}?`}
        description="This permanently removes the testimonial from the database."
        busy={isPending}
        onConfirm={() => {
          if (!deleteTarget?.dbId) return;
          const id = deleteTarget.dbId;
          startTransition(async () => {
            const res = await deleteTestimonialAction(id);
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
