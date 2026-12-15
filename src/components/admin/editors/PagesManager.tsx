"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { MediaAssetItem } from "@/lib/media-library";
import type { PageMetadataRecord, PageSectionRecord } from "@/types";
import {
  movePageSectionOrderAction,
  savePageSectionAction,
  togglePageSectionActiveAction,
} from "@/app/admin/actions/pages";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { useAdminClientCache } from "@/components/admin/AdminClientCache";
import { AdminListRowsSkeleton } from "@/components/admin/AdminSkeletons";
import {
  StatusBanner,
  useUnsavedChangesWarning,
  type AdminBannerMessage,
} from "@/components/admin/StatusBanner";

interface PagesManagerProps {
  pages: PageMetadataRecord[];
  selectedPageKey: string;
  sections: PageSectionRecord[];
  mediaAssets: MediaAssetItem[];
}

interface SectionFieldLabels {
  eyebrow?: string;
  headingBefore?: string;
  headingHighlight?: string;
  headingAfter?: string;
  headingFull?: string;
  subtitle?: string;
  body?: string;
  bodySecondary?: string;
  ctaPrimaryLabel?: string;
  ctaPrimaryHref?: string;
  ctaSecondaryLabel?: string;
  ctaSecondaryHref?: string;
  imageUrl?: string;
  extraLabels?: Record<string, string>;
}

const SECTION_LABELS: Record<string, SectionFieldLabels> = {
  "home.hero": {
    eyebrow: "Hero Eyebrow Tagline",
    headingBefore: "Main Headline (Part 1)",
    headingHighlight: "Main Headline (Highlighted Word)",
    body: "Hero Intro Description",
    ctaPrimaryLabel: "Primary Button Label",
    ctaPrimaryHref: "Primary Button Link",
    ctaSecondaryLabel: "Secondary Button Label",
    ctaSecondaryHref: "Secondary Button Link",
    imageUrl: "Hero Student Photograph",
    extraLabels: {
      badgeLabel: "Floating Photo Badge Label",
      quickStatsSuffix: "Quick Stats Caption Suffix",
      hotlineButtonLabel: "Hotline Pill Button Label",
    },
  },
  "home.stats": {
    eyebrow: "Section Eyebrow",
    headingBefore: "Headline Prefix",
    headingHighlight: "Headline Highlight",
    headingAfter: "Headline Suffix",
    subtitle: "Video Card Caption",
    body: "Track Record Summary",
    ctaPrimaryLabel: "Video Button Label",
  },
  "home.services": {
    eyebrow: "Section Eyebrow",
    headingBefore: "Headline Prefix",
    headingHighlight: "Headline Highlight",
    headingAfter: "Headline Suffix",
    subtitle: "Section Subtitle",
    ctaPrimaryLabel: "Primary Button Label",
    ctaPrimaryHref: "Primary Button Link",
    ctaSecondaryLabel: "Compare Button Label",
    ctaSecondaryHref: "Compare Button Link",
    extraLabels: {
      promoBadge: "Consultation Banner Badge",
      promoTitle: "Consultation Banner Title",
      promoBody: "Consultation Banner Copy",
    },
  },
  "home.partners_about": {
    eyebrow: "Section Eyebrow",
    headingBefore: "Left Panel Heading Prefix",
    headingHighlight: "Left Panel Highlight",
    headingFull: "Right Card Main Heading",
    subtitle: "Right Card Subtitle",
    body: "About Intro Paragraph",
    bodySecondary: "About Second Paragraph",
    ctaPrimaryLabel: "About Button Label",
    ctaPrimaryHref: "About Button Link",
    ctaSecondaryLabel: "Partners Button Label",
    ctaSecondaryHref: "Partners Button Link",
    imageUrl: "University Campus Photograph",
    extraLabels: {
      cardEyebrow: "Right Card Eyebrow Label",
    },
  },
  "home.courses_cta": {
    eyebrow: "Section Eyebrow",
    headingBefore: "Headline Prefix",
    headingHighlight: "Headline Highlight",
    headingFull: "Consultation Banner Headline",
    subtitle: "Disciplines Subtitle",
    body: "Consultation Banner Copy",
    ctaPrimaryLabel: "Courses Button Label",
    ctaPrimaryHref: "Courses Button Link",
    ctaSecondaryLabel: "Counselling Button Label",
    ctaSecondaryHref: "Counselling Button Link",
    imageUrl: "Counselling Banner Image",
    extraLabels: {
      bannerCallLabel: "Banner Phone Button Label",
      coursesHeadingBefore: "Hot Courses Heading Prefix",
      coursesHeadingHighlight: "Hot Courses Heading Highlight",
      coursesSubtitle: "Hot Courses Subtitle",
    },
  },
  "home.blog_events": {
    eyebrow: "Left Card Eyebrow",
    headingBefore: "Events Column Heading",
    headingHighlight: "Blogs Column Heading",
    headingFull: "1-on-1 Session Card Title",
    subtitle: "Session Schedule Note",
    body: "Empty Events Message",
    ctaPrimaryLabel: "Book Session Button Label",
    ctaPrimaryHref: "Book Session Button Link",
    ctaSecondaryLabel: "Events Page Button Label",
    ctaSecondaryHref: "Events Page Button Link",
    imageUrl: "Blog Promo Background Photo",
    extraLabels: {
      blogCtaPrefix: "Blog Panel Link Label",
    },
  },
  "home.office_contact": {
    eyebrow: "Section Eyebrow",
    headingBefore: "Headline Prefix",
    headingHighlight: "Headline Highlight",
    headingAfter: "Headline Suffix",
    headingFull: "Callback Form Heading",
    subtitle: "Office Subtitle",
    body: "Callback Form Intro",
    ctaPrimaryLabel: "Map Button Label",
  },
  "about.banner": {
    headingBefore: "Banner Headline Prefix",
    headingHighlight: "Banner Highlight",
    subtitle: "Banner Lead Paragraph",
    imageUrl: "About Banner Photograph",
    extraLabels: {
      imagePosition: "Photo Focal Crop Position (CSS object-position)",
    },
  },
  "about.story": {
    headingBefore: "Section Headline Prefix",
    headingHighlight: "Section Highlight",
    body: "Opening Story Paragraph",
    bodySecondary: "Supporting Paragraph",
  },
  "services.consultation_cta": {
    headingBefore: "Headline Prefix",
    headingHighlight: "Headline Highlight",
    headingFull: "Consultation Panel Title",
    subtitle: "Consultation Panel Subtitle",
    body: "Consultation Panel Copy",
    ctaPrimaryLabel: "Primary Button Label",
    ctaPrimaryHref: "Primary Button Link",
    ctaSecondaryLabel: "Phone Button Label",
    extraLabels: {
      promoBadge: "Consultation Badge Label",
    },
  },
  "contact.channels": {
    eyebrow: "Channel Card Eyebrow",
    headingBefore: "Channel Heading Prefix",
    headingHighlight: "Channel Highlight",
    headingAfter: "Channel Heading Suffix",
    headingFull: "Enquiry Form Card Heading",
    subtitle: "Enquiry Form Intro",
    body: "WhatsApp Card Description",
    ctaPrimaryLabel: "Map Button Label",
    ctaSecondaryLabel: "WhatsApp Button Label",
  },
};

const DEFAULT_LABELS: Required<Omit<SectionFieldLabels, "extraLabels">> = {
  eyebrow: "Eyebrow Label",
  headingBefore: "Headline Prefix",
  headingHighlight: "Highlighted Headline Phrase",
  headingAfter: "Headline Suffix",
  headingFull: "Section / Card Heading",
  subtitle: "Subtitle / Lead Copy",
  body: "Body Copy",
  bodySecondary: "Secondary Body Copy",
  ctaPrimaryLabel: "Primary Button Label",
  ctaPrimaryHref: "Primary Button URL",
  ctaSecondaryLabel: "Secondary Button Label",
  ctaSecondaryHref: "Secondary Button URL",
  imageUrl: "Section Image",
};

interface FormState {
  eyebrow: string;
  headingBefore: string;
  headingHighlight: string;
  headingAfter: string;
  headingFull: string;
  subtitle: string;
  body: string;
  bodySecondary: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  imageUrl: string;
  imageAlt: string;
  imagePublicId: string | null;
  paragraphs: string[];
  extraScalars: Record<string, string>;
  isActive: boolean;
}

function buildFormState(sec: PageSectionRecord): FormState {
  const extra = sec.extraJson ?? {};
  const paragraphs = Array.isArray(extra.paragraphs)
    ? extra.paragraphs.map((p) => String(p))
    : [];
  const extraScalars: Record<string, string> = {};
  for (const [k, v] of Object.entries(extra)) {
    if (k === "paragraphs") continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      extraScalars[k] = String(v);
    }
  }
  const definedExtraLabels = SECTION_LABELS[`${sec.pageKey}.${sec.sectionKey}`]?.extraLabels;
  if (definedExtraLabels) {
    for (const k of Object.keys(definedExtraLabels)) {
      if (!(k in extraScalars)) {
        extraScalars[k] = "";
      }
    }
  }
  return {
    eyebrow: sec.eyebrow ?? "",
    headingBefore: sec.headingBefore ?? "",
    headingHighlight: sec.headingHighlight ?? "",
    headingAfter: sec.headingAfter ?? "",
    headingFull: sec.headingFull ?? "",
    subtitle: sec.subtitle ?? "",
    body: sec.body ?? "",
    bodySecondary: sec.bodySecondary ?? "",
    ctaPrimaryLabel: sec.ctaPrimaryLabel ?? "",
    ctaPrimaryHref: sec.ctaPrimaryHref ?? "",
    ctaSecondaryLabel: sec.ctaSecondaryLabel ?? "",
    ctaSecondaryHref: sec.ctaSecondaryHref ?? "",
    imageUrl: sec.imageUrl ?? "",
    imageAlt: sec.imageAlt ?? "",
    imagePublicId: sec.imagePublicId ?? null,
    paragraphs,
    extraScalars,
    isActive: sec.isActive,
  };
}

function humanizeExtraKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
}

export function PagesManager({
  pages,
  selectedPageKey,
  sections,
  mediaAssets,
}: PagesManagerProps) {
  const router = useRouter();
  const adminCache = useAdminClientCache();
  const [isPending, startTransition] = useTransition();
  const [activePageKey, setActivePageKey] = useState(selectedPageKey);
  const [activeSections, setActiveSections] = useState<PageSectionRecord[]>(sections);
  const [loadingPage, setLoadingPage] = useState(false);
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [editingSection, setEditingSection] = useState<PageSectionRecord | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);
  const [initialSerialized, setInitialSerialized] = useState<string>("");

  useEffect(() => {
    adminCache?.seedPageSections(selectedPageKey, sections);
  }, [adminCache, sections, selectedPageKey]);

  const isDirty = useMemo(() => {
    if (!editingSection || !formState) return false;
    return JSON.stringify(formState) !== initialSerialized;
  }, [editingSection, formState, initialSerialized]);

  useUnsavedChangesWarning(isDirty);

  const selectedPageMeta = pages.find((p) => p.pageKey === activePageKey);

  const refreshActivePageSections = async (pageKey: string) => {
    adminCache?.invalidatePageSections(pageKey);
    if (adminCache) {
      const fresh = await adminCache.fetchPageSections(pageKey, { force: true });
      setActiveSections(fresh);
    }
    router.refresh();
  };

  const handleSelectPage = (nextKey: string) => {
    if (nextKey === activePageKey) return;
    if (isDirty && !window.confirm("You have unsaved section edits. Discard changes and switch page?")) {
      return;
    }
    setEditingSection(null);
    setFormState(null);
    setActivePageKey(nextKey);

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/admin/pages?page=${encodeURIComponent(nextKey)}`);
    }

    const cached = adminCache?.getPageSections(nextKey);
    if (cached) {
      setActiveSections(cached);
      return;
    }

    if (adminCache) {
      setLoadingPage(true);
      void adminCache
        .fetchPageSections(nextKey)
        .then((nextSections) => {
          setActiveSections(nextSections);
        })
        .catch((err) => {
          setBanner({
            type: "error",
            text: err instanceof Error ? err.message : "Failed to load page sections.",
          });
        })
        .finally(() => {
          setLoadingPage(false);
        });
      return;
    }

    router.push(`/admin/pages?page=${encodeURIComponent(nextKey)}`);
  };

  const openEditor = (sec: PageSectionRecord) => {
    if (isDirty && !window.confirm("Discard unsaved edits in the currently open section?")) {
      return;
    }
    const state = buildFormState(sec);
    setEditingSection(sec);
    setFormState(state);
    setInitialSerialized(JSON.stringify(state));
  };

  const closeEditor = () => {
    if (isDirty && !window.confirm("Discard unsaved edits to this section?")) {
      return;
    }
    setEditingSection(null);
    setFormState(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection || !formState) return;

    const nextExtra: Record<string, unknown> = { ...(editingSection.extraJson ?? {}) };
    for (const [k, v] of Object.entries(formState.extraScalars)) {
      if (v.trim()) {
        nextExtra[k] = v.trim();
      } else {
        delete nextExtra[k];
      }
    }
    if (editingSection.pageKey === "about" && editingSection.sectionKey === "story") {
      const cleaned = formState.paragraphs.map((p) => p.trim()).filter(Boolean);
      nextExtra.paragraphs = cleaned;
    }

    startTransition(async () => {
      const res = await savePageSectionAction({
        id: editingSection.id,
        eyebrow: formState.eyebrow,
        headingBefore: formState.headingBefore,
        headingHighlight: formState.headingHighlight,
        headingAfter: formState.headingAfter,
        headingFull: formState.headingFull,
        subtitle: formState.subtitle,
        body: formState.body,
        bodySecondary: formState.bodySecondary,
        ctaPrimaryLabel: formState.ctaPrimaryLabel,
        ctaPrimaryHref: formState.ctaPrimaryHref,
        ctaSecondaryLabel: formState.ctaSecondaryLabel,
        ctaSecondaryHref: formState.ctaSecondaryHref,
        imageUrl: formState.imageUrl,
        imageAlt: formState.imageAlt,
        imagePublicId: formState.imagePublicId,
        extraJson: Object.keys(nextExtra).length > 0 ? nextExtra : null,
        isActive: formState.isActive,
      });

      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setEditingSection(null);
        setFormState(null);
        await refreshActivePageSections(activePageKey);
      }
    });
  };

  const compositeKey = editingSection ? `${editingSection.pageKey}.${editingSection.sectionKey}` : "";
  const customLabels = SECTION_LABELS[compositeKey] ?? {};

  const labelFor = (field: keyof Omit<SectionFieldLabels, "extraLabels">) =>
    customLabels[field] ?? DEFAULT_LABELS[field];

  const showField = (val: string | null | undefined) => val !== null && val !== undefined;

  return (
    <div className="space-y-6">
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      {/* Page Selector Pills */}
      <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">
              Select Website Page
            </p>
            <p className="text-sm text-body">
              Choose a public route to edit its predefined layout sections safely.
            </p>
          </div>
          {selectedPageMeta && (
            <a
              href={selectedPageMeta.routePath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-navy hover:bg-surface"
            >
              View Live Page ({selectedPageMeta.routePath})
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {pages.map((p) => {
            const active = p.pageKey === activePageKey;
            return (
              <button
                key={p.pageKey}
                type="button"
                onClick={() => handleSelectPage(p.pageKey)}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-navy text-white shadow-xs"
                    : "border border-line bg-surface/60 text-body hover:bg-surface hover:text-navy-deep"
                }`}
              >
                {p.pageLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sections List */}
      <div className="space-y-3">
        {loadingPage ? (
          <AdminListRowsSkeleton rows={5} />
        ) : activeSections.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-muted">
            No editable sections configured for this page yet.
          </div>
        ) : (
          activeSections.map((sec, idx) => {
            const headlinePreview = [
              sec.headingBefore,
              sec.headingHighlight,
              sec.headingAfter,
              sec.headingFull,
            ]
              .filter(Boolean)
              .join(" ")
              .replace(/\n/g, " ");

            return (
              <div
                key={sec.id}
                className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-navy">
                      #{sec.displayOrder}
                    </span>
                    <h2 className="!text-base !font-semibold text-navy-deep">{sec.sectionLabel}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        sec.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {sec.isActive ? "Visible" : "Hidden"}
                    </span>
                  </div>
                  {headlinePreview && (
                    <p className="truncate text-sm text-body">{headlinePreview}</p>
                  )}
                  {(sec.subtitle || sec.body) && (
                    <p className="line-clamp-2 text-xs text-muted">{sec.subtitle || sec.body}</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending || idx === 0}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await movePageSectionOrderAction(activePageKey, sec.id, "up");
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) await refreshActivePageSections(activePageKey);
                      })
                    }
                    aria-label={`Move ${sec.sectionLabel} up`}
                    className="rounded-xl border border-line p-2 text-muted hover:bg-surface hover:text-navy disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending || idx === activeSections.length - 1}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await movePageSectionOrderAction(
                          activePageKey,
                          sec.id,
                          "down",
                        );
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) await refreshActivePageSections(activePageKey);
                      })
                    }
                    aria-label={`Move ${sec.sectionLabel} down`}
                    className="rounded-xl border border-line p-2 text-muted hover:bg-surface hover:text-navy disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await togglePageSectionActiveAction(sec.id);
                        setBanner({ type: res.ok ? "success" : "error", text: res.message });
                        if (res.ok) await refreshActivePageSections(activePageKey);
                      })
                    }
                    title={sec.isActive ? "Hide section" : "Show section"}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-medium text-body hover:bg-surface"
                  >
                    {sec.isActive ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Enable
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditor(sec)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-navy-deep"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Content
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Section Editor Modal */}
      {editingSection && formState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="section-editor-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-brand-red uppercase">
                  {selectedPageMeta?.pageLabel ?? editingSection.pageKey}
                </p>
                <h2 id="section-editor-title" className="!text-lg !font-semibold text-navy-deep">
                  {editingSection.sectionLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                aria-label="Close section editor"
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy-deep"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 space-y-5 overflow-y-auto p-6">
              {(showField(editingSection.eyebrow) || showField(formState.eyebrow)) && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    {labelFor("eyebrow")}
                  </label>
                  <input
                    type="text"
                    value={formState.eyebrow}
                    onChange={(e) => setFormState({ ...formState, eyebrow: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                  />
                </div>
              )}

              {(showField(editingSection.headingBefore) ||
                showField(editingSection.headingHighlight) ||
                showField(editingSection.headingAfter)) && (
                <div className="grid gap-4 sm:grid-cols-3">
                  {showField(editingSection.headingBefore) && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-navy-deep">
                        {labelFor("headingBefore")}
                      </label>
                      <textarea
                        rows={2}
                        value={formState.headingBefore}
                        onChange={(e) =>
                          setFormState({ ...formState, headingBefore: e.target.value })
                        }
                        className="w-full rounded-xl border border-line px-3.5 py-2 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                      />
                    </div>
                  )}
                  {showField(editingSection.headingHighlight) && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-navy-deep">
                        {labelFor("headingHighlight")}
                      </label>
                      <input
                        type="text"
                        value={formState.headingHighlight}
                        onChange={(e) =>
                          setFormState({ ...formState, headingHighlight: e.target.value })
                        }
                        className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                      />
                    </div>
                  )}
                  {showField(editingSection.headingAfter) && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-navy-deep">
                        {labelFor("headingAfter")}
                      </label>
                      <textarea
                        rows={2}
                        value={formState.headingAfter}
                        onChange={(e) =>
                          setFormState({ ...formState, headingAfter: e.target.value })
                        }
                        className="w-full rounded-xl border border-line px-3.5 py-2 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                      />
                    </div>
                  )}
                </div>
              )}

              {showField(editingSection.headingFull) && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    {labelFor("headingFull")}
                  </label>
                  <textarea
                    rows={2}
                    value={formState.headingFull}
                    onChange={(e) => setFormState({ ...formState, headingFull: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                  />
                </div>
              )}

              {showField(editingSection.subtitle) && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    {labelFor("subtitle")}
                  </label>
                  <textarea
                    rows={2}
                    value={formState.subtitle}
                    onChange={(e) => setFormState({ ...formState, subtitle: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                  />
                </div>
              )}

              {showField(editingSection.body) && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    {labelFor("body")}
                  </label>
                  <textarea
                    rows={3}
                    value={formState.body}
                    onChange={(e) => setFormState({ ...formState, body: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                  />
                </div>
              )}

              {showField(editingSection.bodySecondary) && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    {labelFor("bodySecondary")}
                  </label>
                  <textarea
                    rows={3}
                    value={formState.bodySecondary}
                    onChange={(e) => setFormState({ ...formState, bodySecondary: e.target.value })}
                    className="w-full rounded-xl border border-line px-3.5 py-2 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                  />
                </div>
              )}

              {(showField(editingSection.ctaPrimaryLabel) ||
                showField(editingSection.ctaPrimaryHref)) && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {showField(editingSection.ctaPrimaryLabel) && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-navy-deep">
                        {labelFor("ctaPrimaryLabel")}
                      </label>
                      <input
                        type="text"
                        value={formState.ctaPrimaryLabel}
                        onChange={(e) =>
                          setFormState({ ...formState, ctaPrimaryLabel: e.target.value })
                        }
                        className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                      />
                    </div>
                  )}
                  {showField(editingSection.ctaPrimaryHref) && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-navy-deep">
                        {labelFor("ctaPrimaryHref")}
                      </label>
                      <input
                        type="text"
                        value={formState.ctaPrimaryHref}
                        onChange={(e) =>
                          setFormState({ ...formState, ctaPrimaryHref: e.target.value })
                        }
                        placeholder="/contact#enquiry or https://..."
                        className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                      />
                    </div>
                  )}
                </div>
              )}

              {(showField(editingSection.ctaSecondaryLabel) ||
                showField(editingSection.ctaSecondaryHref)) && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {showField(editingSection.ctaSecondaryLabel) && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-navy-deep">
                        {labelFor("ctaSecondaryLabel")}
                      </label>
                      <input
                        type="text"
                        value={formState.ctaSecondaryLabel}
                        onChange={(e) =>
                          setFormState({ ...formState, ctaSecondaryLabel: e.target.value })
                        }
                        className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                      />
                    </div>
                  )}
                  {showField(editingSection.ctaSecondaryHref) && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-navy-deep">
                        {labelFor("ctaSecondaryHref")}
                      </label>
                      <input
                        type="text"
                        value={formState.ctaSecondaryHref}
                        onChange={(e) =>
                          setFormState({ ...formState, ctaSecondaryHref: e.target.value })
                        }
                        placeholder="/destinations or https://..."
                        className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm text-body outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
                      />
                    </div>
                  )}
                </div>
              )}

              {showField(editingSection.imageUrl) && (
                <MediaPicker
                  key={`page-sec-${editingSection.id}`}
                  label={labelFor("imageUrl")}
                  category="pages"
                  value={formState.imageUrl}
                  altValue={formState.imageAlt}
                  publicIdValue={formState.imagePublicId}
                  onChangeUrl={(url) =>
                    setFormState((prev) => (prev ? { ...prev, imageUrl: url } : prev))
                  }
                  onChangeAlt={(alt) =>
                    setFormState((prev) => (prev ? { ...prev, imageAlt: alt } : prev))
                  }
                  onChangePublicId={(pid) =>
                    setFormState((prev) => (prev ? { ...prev, imagePublicId: pid } : prev))
                  }
                  onChangeMedia={({ url, publicId }) =>
                    setFormState((prev) =>
                      prev ? { ...prev, imageUrl: url, imagePublicId: publicId } : prev,
                    )
                  }
                  assets={mediaAssets}
                  idPrefix={`page-sec-${editingSection.id}`}
                />
              )}

              {/* About Story Paragraphs Editor */}
              {editingSection.pageKey === "about" && editingSection.sectionKey === "story" && (
                <div className="space-y-3 rounded-xl border border-line bg-surface/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-navy-deep">
                      Full Story Paragraphs
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormState({ ...formState, paragraphs: [...formState.paragraphs, ""] })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-navy px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Paragraph
                    </button>
                  </div>
                  {formState.paragraphs.map((p, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <textarea
                        rows={2}
                        value={p}
                        onChange={(e) => {
                          const next = [...formState.paragraphs];
                          next[i] = e.target.value;
                          setFormState({ ...formState, paragraphs: next });
                        }}
                        className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-body outline-none focus:border-navy"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = formState.paragraphs.filter((_, idx) => idx !== i);
                          setFormState({ ...formState, paragraphs: next });
                        }}
                        aria-label={`Remove paragraph ${i + 1}`}
                        className="rounded-lg border border-line bg-white p-2 text-muted hover:text-brand-red"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Section-specific Extra Copy Fields */}
              {Object.keys(formState.extraScalars).length > 0 && (
                <div className="grid gap-4 rounded-xl border border-line bg-surface/40 p-4 sm:grid-cols-2">
                  {Object.entries(formState.extraScalars).map(([key, val]) => (
                    <div key={key}>
                      <label className="mb-1 block text-xs font-semibold text-navy-deep">
                        {customLabels.extraLabels?.[key] ?? humanizeExtraKey(key)}
                      </label>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            extraScalars: { ...formState.extraScalars, [key]: e.target.value },
                          })
                        }
                        className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-body outline-none focus:border-navy"
                      />
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2.5 text-sm font-medium text-navy-deep">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) => setFormState({ ...formState, isActive: e.target.checked })}
                  className="h-4 w-4 rounded border-line text-navy focus:ring-navy"
                />
                Section visible on the public website
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={closeEditor}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body hover:bg-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-brand-red px-5 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save & Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
