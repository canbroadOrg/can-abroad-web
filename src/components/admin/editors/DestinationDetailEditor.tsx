"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import type { Destination, DestinationSection, IntakeInfo } from "@/types";
import type { MediaAssetItem } from "@/lib/media-library";
import {
  deleteDestinationSectionAction,
  moveDestinationSectionAction,
  saveDestinationAction,
  saveDestinationIntakeAction,
  saveDestinationSectionAction,
} from "@/app/admin/actions/destinations";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import {
  StatusBanner,
  useUnsavedChangesWarning,
  type AdminBannerMessage,
} from "@/components/admin/StatusBanner";

interface DestinationDetailEditorProps {
  destination: Destination;
  intake: IntakeInfo | null;
  mediaAssets: MediaAssetItem[];
}

export function DestinationDetailEditor({
  destination,
  intake,
  mediaAssets,
}: DestinationDetailEditorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [dirty, setDirty] = useState(false);

  const [destForm, setDestForm] = useState({
    name: destination.name,
    slug: destination.slug,
    ctaLabel: destination.ctaLabel,
    summary: destination.summary,
    imageUrl: destination.image.src,
    imageAlt: destination.image.alt,
    imagePublicId: destination.image.publicId ?? null,
    capital: destination.facts.capital,
    language: destination.facts.language,
    currency: destination.facts.currency,
    articleTitle: destination.article.title,
    seoTitle: destination.seoTitle ?? "",
    seoDescription: destination.seoDescription ?? "",
    displayOrder: destination.displayOrder ?? 1,
    isActive: destination.isActive ?? true,
  });

  const [intakeForm, setIntakeForm] = useState({
    seasons: intake?.seasons ?? "",
    notes: intake?.notes ?? "",
    disclaimer: intake?.disclaimer ?? "",
    isFeatured: intake?.isFeatured ?? false,
    isActive: intake?.isActive ?? true,
  });

  const [sectionsState, setSectionsState] = useState<DestinationSection[]>(
    destination.article.sections,
  );
  const [newSection, setNewSection] = useState({ heading: "", body: "" });
  const [deleteSecTarget, setDeleteSecTarget] = useState<DestinationSection | null>(null);

  useUnsavedChangesWarning(dirty);

  const destId = destination.id!;

  const handleSaveDestination = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveDestinationAction({ id: destId, ...destForm });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setDirty(false);
        router.refresh();
      }
    });
  };

  const handleSaveIntake = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveDestinationIntakeAction({
        destinationId: destId,
        ...intakeForm,
      });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setDirty(false);
        router.refresh();
      }
    });
  };

  const handleSaveSection = (sec: DestinationSection) => {
    startTransition(async () => {
      const res = await saveDestinationSectionAction({
        destinationId: destId,
        sectionId: sec.id,
        heading: sec.heading,
        body: sec.body,
      });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setDirty(false);
        router.refresh();
      }
    });
  };

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveDestinationSectionAction({
        destinationId: destId,
        heading: newSection.heading,
        body: newSection.body,
      });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setNewSection({ heading: "", body: "" });
        router.refresh();
      }
    });
  };

  const handleMoveSection = (sectionId: number, direction: "up" | "down") => {
    startTransition(async () => {
      const res = await moveDestinationSectionAction(destId, sectionId, direction);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const handleConfirmDeleteSection = () => {
    if (!deleteSecTarget?.id) return;
    const secId = deleteSecTarget.id;
    startTransition(async () => {
      const res = await deleteDestinationSectionAction(destId, secId);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      setDeleteSecTarget(null);
      if (res.ok) {
        setSectionsState((prev) => prev.filter((s) => s.id !== secId));
        router.refresh();
      }
    });
  };

  // Sync sections when server reloads props after refresh
  if (
    destination.article.sections.length !== sectionsState.length &&
    !dirty
  ) {
    setSectionsState(destination.article.sections);
  }

  return (
    <div className="space-y-8">
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      {/* Core Destination Details */}
      <form
        onSubmit={handleSaveDestination}
        className="rounded-2xl border border-line bg-white p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <h2 className="!text-lg !font-semibold text-navy-deep">
              Country Overview, Facts &amp; SEO
            </h2>
            <p className="text-xs text-muted">
              Changes appear immediately on /destinations and /destinations/{destForm.slug}.
            </p>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Overview
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">Country Name</label>
            <input
              type="text"
              required
              value={destForm.name}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, name: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">URL Slug</label>
            <input
              type="text"
              required
              value={destForm.slug}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, slug: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">CTA Label</label>
            <input
              type="text"
              required
              value={destForm.ctaLabel}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, ctaLabel: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">Capital</label>
            <input
              type="text"
              required
              value={destForm.capital}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, capital: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">Language</label>
            <input
              type="text"
              required
              value={destForm.language}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, language: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">Currency</label>
            <input
              type="text"
              required
              value={destForm.currency}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, currency: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-navy-deep">Summary</label>
          <textarea
            rows={3}
            required
            value={destForm.summary}
            onChange={(e) => {
              setDirty(true);
              setDestForm((p) => ({ ...p, summary: e.target.value }));
            }}
            className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-navy-deep">
            Guide Article Title
          </label>
          <input
            type="text"
            required
            value={destForm.articleTitle}
            onChange={(e) => {
              setDirty(true);
              setDestForm((p) => ({ ...p, articleTitle: e.target.value }));
            }}
            className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
          />
        </div>

        <MediaPicker
          key={`dest-detail-${destination.id}`}
          label="Hero & Card Image"
          category="destinations"
          value={destForm.imageUrl}
          altValue={destForm.imageAlt}
          publicIdValue={destForm.imagePublicId}
          assets={mediaAssets}
          required
          idPrefix="dest-detail"
          onChangeUrl={(url) => {
            setDirty(true);
            setDestForm((p) => ({ ...p, imageUrl: url }));
          }}
          onChangeAlt={(alt) => {
            setDirty(true);
            setDestForm((p) => ({ ...p, imageAlt: alt }));
          }}
          onChangePublicId={(pid) => {
            setDirty(true);
            setDestForm((p) => ({ ...p, imagePublicId: pid }));
          }}
          onChangeMedia={({ url, publicId }) => {
            setDirty(true);
            setDestForm((p) => ({ ...p, imageUrl: url, imagePublicId: publicId }));
          }}
        />

        <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">SEO Title</label>
            <input
              type="text"
              value={destForm.seoTitle}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, seoTitle: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">SEO Description</label>
            <input
              type="text"
              value={destForm.seoDescription}
              onChange={(e) => {
                setDirty(true);
                setDestForm((p) => ({ ...p, seoDescription: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
        </div>
      </form>

      {/* Associated Intake Information */}
      <form
        onSubmit={handleSaveIntake}
        className="rounded-2xl border border-line bg-white p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <h2 className="!text-lg !font-semibold text-navy-deep">
              Intake Seasons for {destination.name}
            </h2>
            <p className="text-xs text-muted">
              Displayed on the destination sidebar, Course Explorer, and Intakes page.
            </p>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Intake
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">
              Intake Seasons <span className="text-brand-red">*</span>
            </label>
            <input
              type="text"
              required
              value={intakeForm.seasons}
              onChange={(e) => {
                setDirty(true);
                setIntakeForm((p) => ({ ...p, seasons: e.target.value }));
              }}
              placeholder="e.g. September & January"
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">Notes (Optional)</label>
            <input
              type="text"
              value={intakeForm.notes}
              onChange={(e) => {
                setDirty(true);
                setIntakeForm((p) => ({ ...p, notes: e.target.value }));
              }}
              className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-navy-deep">
            Intake Disclaimer Override (Optional)
          </label>
          <input
            type="text"
            value={intakeForm.disclaimer}
            onChange={(e) => {
              setDirty(true);
              setIntakeForm((p) => ({ ...p, disclaimer: e.target.value }));
            }}
            className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
          />
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm text-navy-deep">
            <input
              type="checkbox"
              checked={intakeForm.isFeatured}
              onChange={(e) => {
                setDirty(true);
                setIntakeForm((p) => ({ ...p, isFeatured: e.target.checked }));
              }}
              className="h-4 w-4 rounded border-line"
            />
            <span>Featured on Homepage Intakes</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-navy-deep">
            <input
              type="checkbox"
              checked={intakeForm.isActive}
              onChange={(e) => {
                setDirty(true);
                setIntakeForm((p) => ({ ...p, isActive: e.target.checked }));
              }}
              className="h-4 w-4 rounded border-line"
            />
            <span>Intake Active</span>
          </label>
        </div>
      </form>

      {/* Destination Guide Sections Editor */}
      <section className="rounded-2xl border border-line bg-white p-6 shadow-xs space-y-5">
        <div className="border-b border-line pb-4">
          <h2 className="!text-lg !font-semibold text-navy-deep">
            Destination Guide Sections ({destination.article.sections.length})
          </h2>
          <p className="text-xs text-muted">
            Edit headings, long-form paragraphs, reorder sections, or add new sections.
          </p>
        </div>

        <div className="space-y-4">
          {destination.article.sections.map((sec, idx) => {
            const localSec = sectionsState.find((s) => s.id === sec.id) ?? sec;
            return (
              <div
                key={sec.id ?? idx}
                className="rounded-2xl border border-line bg-surface/50 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-navy uppercase">
                    Section #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isPending || idx === 0}
                      onClick={() => sec.id && handleMoveSection(sec.id, "up")}
                      aria-label="Move section up"
                      className="rounded-lg border border-line bg-white p-1.5 text-muted hover:text-navy disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending || idx === destination.article.sections.length - 1}
                      onClick={() => sec.id && handleMoveSection(sec.id, "down")}
                      aria-label="Move section down"
                      className="rounded-lg border border-line bg-white p-1.5 text-muted hover:text-navy disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleSaveSection(localSec)}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setDeleteSecTarget(sec)}
                      aria-label={`Delete section ${sec.heading}`}
                      className="rounded-lg border border-line bg-white p-1.5 text-muted hover:border-brand-red hover:text-brand-red"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">Heading</label>
                  <input
                    type="text"
                    value={localSec.heading}
                    onChange={(e) => {
                      setDirty(true);
                      const val = e.target.value;
                      setSectionsState((prev) =>
                        prev.map((item) =>
                          item.id === sec.id ? { ...item, heading: val } : item,
                        ),
                      );
                    }}
                    className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">Body</label>
                  <textarea
                    rows={4}
                    value={localSec.body}
                    onChange={(e) => {
                      setDirty(true);
                      const val = e.target.value;
                      setSectionsState((prev) =>
                        prev.map((item) =>
                          item.id === sec.id ? { ...item, body: val } : item,
                        ),
                      );
                    }}
                    className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm leading-relaxed outline-none focus:border-navy"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Add New Guide Section */}
        <form
          onSubmit={handleAddSection}
          className="mt-6 rounded-2xl border border-dashed border-navy/30 bg-surface p-5 space-y-3"
        >
          <h3 className="!text-base !font-semibold text-navy-deep">Add New Guide Section</h3>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">Heading</label>
            <input
              type="text"
              required
              value={newSection.heading}
              onChange={(e) => setNewSection((p) => ({ ...p, heading: e.target.value }))}
              placeholder="e.g. Scholarships & Living Costs"
              className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-navy-deep">Body</label>
            <textarea
              rows={3}
              required
              value={newSection.body}
              onChange={(e) => setNewSection((p) => ({ ...p, body: e.target.value }))}
              placeholder="Write detailed guidance for this section..."
              className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Guide Section
          </button>
        </form>
      </section>

      <ConfirmDialog
        open={Boolean(deleteSecTarget)}
        title="Delete guide section?"
        description={`Remove "${deleteSecTarget?.heading}" from ${destination.name}? Remaining sections will be renumbered automatically.`}
        busy={isPending}
        onConfirm={handleConfirmDeleteSection}
        onCancel={() => setDeleteSecTarget(null)}
      />
    </div>
  );
}
