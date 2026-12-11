"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Award,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { MediaAssetItem } from "@/lib/media-library";
import { getOptimizedImageSrc, isCloudinaryUrl } from "@/lib/cloudinary-url";
import { slugify } from "@/lib/admin-validation";
import type { AcceptedStudent } from "@/types";
import {
  deleteAcceptedStudentAction,
  moveAcceptedStudentOrderAction,
  saveAcceptedStudentAction,
  toggleAcceptedStudentActiveAction,
} from "@/app/admin/actions/accepted-students";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import {
  StatusBanner,
  useUnsavedChangesWarning,
  type AdminBannerMessage,
} from "@/components/admin/StatusBanner";

interface AcceptedStudentsManagerProps {
  initialItems: AcceptedStudent[];
  mediaAssets: MediaAssetItem[];
}

interface AcceptedStudentForm {
  id?: number;
  slug: string;
  studentName: string;
  universityName: string;
  courseName: string;
  destinationLabel: string;
  photoUrl: string;
  photoAlt: string;
  photoPublicId: string | null;
  photoPosition: string;
  displayOrder: number;
  isActive: boolean;
}

const POSITION_PRESETS = [
  { label: "Top Portrait Focus (50% 20%)", value: "50% 20%" },
  { label: "Top Edge (50% 0%)", value: "50% 0%" },
  { label: "Upper Middle (50% 35%)", value: "50% 35%" },
  { label: "Center (50% 50%)", value: "50% 50%" },
];

export function AcceptedStudentsManager({
  initialItems,
  mediaAssets,
}: AcceptedStudentsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [editing, setEditing] = useState<AcceptedStudentForm | null>(null);
  const [initialEditingSnapshot, setInitialEditingSnapshot] = useState<string>("");
  const [createSessionKey, setCreateSessionKey] = useState<number>(0);
  const [isMediaUploading, setIsMediaUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AcceptedStudent | null>(null);

  const isDirty = editing !== null && JSON.stringify(editing) !== initialEditingSnapshot;
  useUnsavedChangesWarning(isDirty);

  function startCreate() {
    const nextOrder =
      initialItems.length > 0
        ? Math.max(...initialItems.map((i) => i.displayOrder ?? 0)) + 1
        : 1;
    const form: AcceptedStudentForm = {
      slug: "",
      studentName: "",
      universityName: "",
      courseName: "",
      destinationLabel: "",
      photoUrl: "",
      photoAlt: "",
      photoPublicId: null,
      photoPosition: "50% 20%",
      displayOrder: nextOrder,
      isActive: true,
    };
    setCreateSessionKey((k) => k + 1);
    setIsMediaUploading(false);
    setEditing(form);
    setInitialEditingSnapshot(JSON.stringify(form));
  }

  function startEdit(item: AcceptedStudent) {
    const form: AcceptedStudentForm = {
      id: item.id,
      slug: item.slug,
      studentName: item.studentName,
      universityName: item.universityName,
      courseName: item.courseName,
      destinationLabel: item.destinationLabel ?? "",
      photoUrl: item.photo.src,
      photoAlt: item.photo.alt,
      photoPublicId: item.photo.publicId ?? null,
      photoPosition: item.photoPosition || "50% 20%",
      displayOrder: item.displayOrder ?? 1,
      isActive: item.isActive,
    };
    setIsMediaUploading(false);
    setEditing(form);
    setInitialEditingSnapshot(JSON.stringify(form));
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBanner(null);

    startTransition(async () => {
      const res = await saveAcceptedStudentAction({
        id: editing.id,
        slug: editing.slug || slugify(`${editing.studentName}-${editing.universityName}`),
        studentName: editing.studentName,
        universityName: editing.universityName,
        courseName: editing.courseName,
        destinationLabel: editing.destinationLabel || null,
        photoUrl: editing.photoUrl,
        photoAlt: editing.photoAlt || `Portrait of ${editing.studentName}`,
        photoPublicId: editing.photoPublicId,
        photoPosition: editing.photoPosition,
        displayOrder: editing.displayOrder,
        isActive: editing.isActive,
      });

      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setEditing(null);
        setInitialEditingSnapshot("");
        router.refresh();
      }
    });
  }

  function handleToggleActive(item: AcceptedStudent) {
    startTransition(async () => {
      const res = await toggleAcceptedStudentActiveAction(item.id, !item.isActive);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  }

  function handleMove(item: AcceptedStudent, direction: "up" | "down") {
    startTransition(async () => {
      const res = await moveAcceptedStudentOrderAction(item.id, direction);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteAcceptedStudentAction(deleteTarget.id);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      setDeleteTarget(null);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div>
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {initialItems.length} accepted student{initialItems.length === 1 ? "" : "s"} configured ·{" "}
          {initialItems.filter((i) => i.isActive).length} published on homepage
        </p>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-red-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Accepted Student
        </button>
      </div>

      {initialItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-navy">
            <Award className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 !text-lg !font-semibold text-navy-deep">
            No Accepted Student Cards Added Yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted">
            While no university acceptance cards are published here, the homepage carousel honestly
            displays CANBROAD&apos;s existing verified student testimonials as a fallback. Add real
            student university offers here whenever ready.
          </p>
          <button
            type="button"
            onClick={startCreate}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-deep"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add First Acceptance Card
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {initialItems.map((item, idx) => (
            <div
              key={item.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition ${
                item.isActive ? "border-line" : "border-amber-200 bg-amber-50/20"
              }`}
            >
              {/* Status Strip */}
              <div className="flex items-center justify-between border-b border-line/70 bg-surface/60 px-3.5 py-2 text-xs">
                <span className="font-mono text-muted">Order #{idx + 1}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    item.isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {item.isActive ? "Published" : "Draft"}
                </span>
              </div>

              {/* Card Preview mirroring Public Design */}
              <div className="px-4 py-3.5 text-center">
                <span className="font-accent text-sm font-semibold italic text-muted">
                  Accepted to
                </span>
                <h3 className="mt-0.5 truncate !text-base !font-normal text-navy-deep">
                  {item.universityName}
                </h3>
              </div>

              <div className="h-1 w-full bg-brand-red" />

              <div className="relative h-48 w-full bg-surface">
                <Image
                  src={getOptimizedImageSrc(item.photo.src, "avatar")}
                  alt={item.photo.alt}
                  fill
                  unoptimized={isCloudinaryUrl(item.photo.src)}
                  sizes="(max-width: 768px) 100vw, 25vw"
                  className="object-cover"
                  style={{ objectPosition: item.photoPosition || "50% 20%" }}
                />
              </div>

              <div className="flex-1 px-4 py-4 text-center">
                <h4 className="!text-base !font-medium text-navy-deep">{item.studentName}</h4>
                <p className="mt-0.5 text-sm text-muted">{item.courseName}</p>
                {item.destinationLabel && (
                  <p className="mt-1 text-[11px] font-medium text-navy">{item.destinationLabel}</p>
                )}
              </div>

              {/* Admin Controls */}
              <div className="flex items-center justify-between border-t border-line bg-surface/40 px-3.5 py-2.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isPending || idx === 0}
                    onClick={() => handleMove(item, "up")}
                    aria-label={`Move ${item.studentName} up`}
                    className="rounded-lg border border-line bg-white p-1.5 text-muted hover:text-navy disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending || idx === initialItems.length - 1}
                    onClick={() => handleMove(item, "down")}
                    aria-label={`Move ${item.studentName} down`}
                    className="rounded-lg border border-line bg-white p-1.5 text-muted hover:text-navy disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleActive(item)}
                    aria-label={item.isActive ? "Unpublish" : "Publish"}
                    title={item.isActive ? "Unpublish card" : "Publish card"}
                    className="rounded-lg border border-line bg-white p-1.5 text-navy hover:bg-soft"
                  >
                    {item.isActive ? (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-navy hover:bg-soft"
                  >
                    <Edit3 className="h-3 w-3" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.studentName}`}
                    className="rounded-lg border border-brand-red/30 bg-white p-1.5 text-brand-red-dark hover:bg-brand-red/5"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="accepted-student-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between border-b border-line pb-4">
              <h2 id="accepted-student-modal-title" className="!text-lg !font-semibold text-navy-deep">
                {editing.id ? `Edit Acceptance Card: ${editing.studentName}` : "New Accepted Student"}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-muted hover:bg-surface hover:text-navy"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={editing.studentName}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        studentName: e.target.value,
                        slug: editing.id
                          ? editing.slug
                          : slugify(`${e.target.value}-${editing.universityName}`),
                      })
                    }
                    placeholder="e.g. Anjana Krishnan"
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    University Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={220}
                    value={editing.universityName}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        universityName: e.target.value,
                        slug: editing.id
                          ? editing.slug
                          : slugify(`${editing.studentName}-${e.target.value}`),
                      })
                    }
                    placeholder="e.g. University of Hertfordshire"
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Course / Program Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={220}
                    value={editing.courseName}
                    onChange={(e) => setEditing({ ...editing, courseName: e.target.value })}
                    placeholder="e.g. MSc Data Science"
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Country / Destination (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editing.destinationLabel}
                    onChange={(e) => setEditing({ ...editing, destinationLabel: e.target.value })}
                    placeholder="e.g. United Kingdom"
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <MediaPicker
                key={editing.id ? `edit-${editing.id}` : `create-${createSessionKey}`}
                label="Student Photograph *"
                category="testimonials"
                value={editing.photoUrl}
                altValue={editing.photoAlt}
                publicIdValue={editing.photoPublicId}
                onChangeUrl={(url) =>
                  setEditing((prev) => (prev ? { ...prev, photoUrl: url } : prev))
                }
                onChangeAlt={(alt) =>
                  setEditing((prev) => (prev ? { ...prev, photoAlt: alt } : prev))
                }
                onChangePublicId={(pid) =>
                  setEditing((prev) => (prev ? { ...prev, photoPublicId: pid } : prev))
                }
                onChangeMedia={({ url, publicId }) =>
                  setEditing((prev) =>
                    prev ? { ...prev, photoUrl: url, photoPublicId: publicId } : prev,
                  )
                }
                onUploadStateChange={setIsMediaUploading}
                assets={mediaAssets}
                required
                idPrefix="accepted-student-media"
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Portrait Crop Focus
                  </label>
                  <select
                    value={editing.photoPosition}
                    onChange={(e) => setEditing({ ...editing, photoPosition: e.target.value })}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  >
                    {POSITION_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editing.displayOrder}
                    onChange={(e) =>
                      setEditing({ ...editing, displayOrder: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-navy-deep">
                    <input
                      type="checkbox"
                      checked={editing.isActive}
                      onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-line text-navy"
                    />
                    Published on Homepage
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending || isMediaUploading}
                className="rounded-xl bg-brand-red px-5 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
              >
                {isPending ? "Saving..." : isMediaUploading ? "Uploading..." : "Save Card"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Accepted Student?"
        description={`Remove "${deleteTarget?.studentName ?? ""}" (${deleteTarget?.universityName ?? ""}) from Accepted Students?`}
        confirmLabel="Delete Card"
        busy={isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
