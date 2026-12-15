"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type {
  CourseItem,
  Destination,
  PartnerUniversity,
  StudyArea,
  StudyLevel,
} from "@/types";
import { slugify } from "@/lib/admin-validation";
import {
  deleteCourseAction,
  deleteStudyAreaAction,
  deleteStudyLevelAction,
  saveCourseAction,
  saveStudyAreaAction,
  saveStudyLevelAction,
  toggleCourseFieldAction,
} from "@/app/admin/actions/courses";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";
import type { MediaAssetItem } from "@/lib/media-library";

interface CoursesManagerProps {
  initialCourses: CourseItem[];
  initialLevels: StudyLevel[];
  initialAreas: StudyArea[];
  destinations: Destination[];
  universities: PartnerUniversity[];
  mediaAssets: MediaAssetItem[];
}

export function CoursesManager({
  initialCourses,
  initialLevels,
  initialAreas,
  destinations,
  universities,
  mediaAssets,
}: CoursesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"courses" | "levels" | "areas">("courses");
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);

  const [search, setSearch] = useState("");
  const [filterDest, setFilterDest] = useState("all");
  const [filterLevel, setFilterLevel] = useState("all");
  const [filterArea, setFilterArea] = useState("all");

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [areaModalOpen, setAreaModalOpen] = useState(false);

  const [deleteCourseTarget, setDeleteCourseTarget] = useState<CourseItem | null>(null);
  const [deleteLevelTarget, setDeleteLevelTarget] = useState<StudyLevel | null>(null);
  const [deleteAreaTarget, setDeleteAreaTarget] = useState<StudyArea | null>(null);

  const [courseForm, setCourseForm] = useState({
    id: undefined as number | undefined,
    title: "",
    slug: "",
    destinationId: destinations[0]?.id ?? 1,
    studyLevelId: initialLevels[0]?.id ?? 1,
    studyAreaId: initialAreas[0]?.id ?? 1,
    universityId: "",
    duration: "",
    intakeMonths: "",
    tuitionNote: "",
    description: "",
    imageUrl: "",
    imageAlt: "",
    imagePublicId: null as string | null,
    isFeatured: false,
    isActive: true,
    displayOrder: initialCourses.length + 1,
  });

  const [levelForm, setLevelForm] = useState({
    id: undefined as number | undefined,
    name: "",
    slug: "",
    shortCode: "",
    description: "",
    displayOrder: initialLevels.length + 1,
    isActive: true,
  });

  const [areaForm, setAreaForm] = useState({
    id: undefined as number | undefined,
    label: "",
    slug: "",
    description: "",
    iconName: "Compass",
    imageUrl: "",
    imageAlt: "",
    imagePublicId: null as string | null,
    displayOrder: initialAreas.length + 1,
    isActive: true,
  });

  const filteredCourses = useMemo(
    () =>
      initialCourses.filter((c) => {
        if (filterDest !== "all" && String(c.destinationId) !== filterDest) return false;
        if (filterLevel !== "all" && String(c.studyLevelId) !== filterLevel) return false;
        if (filterArea !== "all" && String(c.studyAreaId) !== filterArea) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            c.title.toLowerCase().includes(q) ||
            c.destinationName.toLowerCase().includes(q) ||
            (c.universityName ?? "").toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [filterArea, filterDest, filterLevel, initialCourses, search],
  );

  const openCreateCourse = () => {
    setCourseForm({
      id: undefined,
      title: "",
      slug: "",
      destinationId: destinations[0]?.id ?? 1,
      studyLevelId: initialLevels[0]?.id ?? 1,
      studyAreaId: initialAreas[0]?.id ?? 1,
      universityId: "",
      duration: "",
      intakeMonths: "",
      tuitionNote: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      imagePublicId: null,
      isFeatured: false,
      isActive: true,
      displayOrder: initialCourses.length + 1,
    });
    setCourseModalOpen(true);
  };

  const openEditCourse = (c: CourseItem) => {
    setCourseForm({
      id: c.id,
      title: c.title,
      slug: c.slug,
      destinationId: c.destinationId,
      studyLevelId: c.studyLevelId,
      studyAreaId: c.studyAreaId,
      universityId: c.universityId ? String(c.universityId) : "",
      duration: c.duration ?? "",
      intakeMonths: c.intakeMonths ?? "",
      tuitionNote: c.tuitionNote ?? "",
      description: c.description ?? "",
      imageUrl: c.imageUrl ?? "",
      imageAlt: c.imageAlt ?? "",
      imagePublicId: c.imagePublicId ?? null,
      isFeatured: c.isFeatured,
      isActive: c.isActive,
      displayOrder: c.displayOrder,
    });
    setCourseModalOpen(true);
  };

  return (
    <div>
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2 border-b border-line pb-3">
        {[
          { key: "courses" as const, label: `Courses (${initialCourses.length})` },
          { key: "levels" as const, label: `Study Levels (${initialLevels.length})` },
          { key: "areas" as const, label: `Study Areas (${initialAreas.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              tab === t.key
                ? "bg-navy text-white shadow-xs"
                : "bg-white text-body border border-line hover:border-navy"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* COURSES TAB */}
      {tab === "courses" && (
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search courses..."
                  className="w-full rounded-xl border border-line bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-navy focus:bg-white"
                />
              </div>
              <select
                value={filterDest}
                onChange={(e) => setFilterDest(e.target.value)}
                className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none"
              >
                <option value="all">All Countries</option>
                {destinations.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none"
              >
                <option value="all">All Levels</option>
                {initialLevels.map((l) => (
                  <option key={l.id} value={String(l.id)}>
                    {l.name}
                  </option>
                ))}
              </select>
              <select
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none"
              >
                <option value="all">All Areas</option>
                {initialAreas.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={openCreateCourse}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Course
            </button>
          </div>

          {filteredCourses.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-10 text-center shadow-xs">
              <GraduationCap className="mx-auto h-10 w-10 text-muted/60" aria-hidden="true" />
              <h2 className="mt-3 !text-lg !font-semibold text-navy-deep">No Courses Listed</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                No individual courses have been added yet (zero fabricated courses were seeded). Add
                real courses whenever verified data is ready.
              </p>
              <button
                type="button"
                onClick={openCreateCourse}
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Course
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
                    <tr>
                      <th className="px-4 py-3 font-medium">Course Title</th>
                      <th className="px-4 py-3 font-medium">Destination &amp; University</th>
                      <th className="px-4 py-3 font-medium">Level &amp; Area</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredCourses.map((c) => (
                      <tr key={c.id} className="hover:bg-surface/40">
                        <td className="px-4 py-3">
                          <p className="font-medium text-navy-deep">{c.title}</p>
                          <p className="text-xs text-muted">
                            {[c.duration, c.intakeMonths].filter(Boolean).join(" · ") || `/courses/${c.slug}`}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-body">
                          <p className="font-medium">{c.destinationName}</p>
                          {c.universityName && <p className="text-muted">{c.universityName}</p>}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="inline-block rounded bg-surface px-2 py-0.5 font-medium text-navy">
                            {c.studyLevelName}
                          </span>{" "}
                          <span className="text-body">{c.studyAreaLabel}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await toggleCourseFieldAction(c.id, "is_active");
                                  setBanner({ type: res.ok ? "success" : "error", text: res.message });
                                  if (res.ok) router.refresh();
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                c.isActive
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-slate-200 bg-slate-100 text-slate-600"
                              }`}
                            >
                              {c.isActive ? (
                                <>
                                  <Eye className="h-3 w-3" aria-hidden="true" /> Active
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-3 w-3" aria-hidden="true" /> Hidden
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await toggleCourseFieldAction(c.id, "is_featured");
                                  setBanner({ type: res.ok ? "success" : "error", text: res.message });
                                  if (res.ok) router.refresh();
                                })
                              }
                              aria-label="Toggle featured"
                              className={`rounded p-1 ${
                                c.isFeatured ? "text-amber-500" : "text-slate-300"
                              }`}
                            >
                              <Star
                                className={`h-4 w-4 ${c.isFeatured ? "fill-amber-400" : ""}`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditCourse(c)}
                              className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteCourseTarget(c)}
                              aria-label={`Delete ${c.title}`}
                              className="rounded-lg border border-line p-1.5 text-muted hover:border-brand-red hover:text-brand-red"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STUDY LEVELS TAB */}
      {tab === "levels" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setLevelForm({
                  id: undefined,
                  name: "",
                  slug: "",
                  shortCode: "",
                  description: "",
                  displayOrder: initialLevels.length + 1,
                  isActive: true,
                });
                setLevelModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Study Level
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {initialLevels.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-xs text-muted">#{l.displayOrder}</td>
                    <td className="px-4 py-3 font-medium text-navy-deep">{l.name}</td>
                    <td className="px-4 py-3 text-xs">{l.shortCode}</td>
                    <td className="px-4 py-3 text-xs">
                      {l.isActive ? "Active" : "Inactive"}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLevelForm({
                            id: l.id,
                            name: l.name,
                            slug: l.slug,
                            shortCode: l.shortCode,
                            description: l.description ?? "",
                            displayOrder: l.displayOrder,
                            isActive: l.isActive,
                          });
                          setLevelModalOpen(true);
                        }}
                        className="rounded-lg bg-navy px-2.5 py-1 text-xs font-medium text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteLevelTarget(l)}
                        className="rounded-lg border border-line p-1.5 text-muted hover:text-brand-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STUDY AREAS TAB */}
      {tab === "areas" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setAreaForm({
                  id: undefined,
                  label: "",
                  slug: "",
                  description: "",
                  iconName: "Compass",
                  imageUrl: "",
                  imageAlt: "",
                  imagePublicId: null,
                  displayOrder: initialAreas.length + 1,
                  isActive: true,
                });
                setAreaModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Study Area
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Label</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {initialAreas.map((a) => (
                  <tr key={a.slug}>
                    <td className="px-4 py-3 text-xs text-muted">#{a.displayOrder}</td>
                    <td className="px-4 py-3 font-medium text-navy-deep">{a.label}</td>
                    <td className="px-4 py-3 text-xs text-body">{a.description}</td>
                    <td className="px-4 py-3 text-xs">
                      {a.isActive ? "Active" : "Inactive"}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAreaForm({
                            id: a.id,
                            label: a.label,
                            slug: a.slug,
                            description: a.description,
                            iconName: a.iconName ?? "Compass",
                            imageUrl: a.imageUrl ?? "",
                            imageAlt: a.imageAlt ?? "",
                            imagePublicId: a.imagePublicId ?? null,
                            displayOrder: a.displayOrder ?? 1,
                            isActive: a.isActive ?? true,
                          });
                          setAreaModalOpen(true);
                        }}
                        className="rounded-lg bg-navy px-2.5 py-1 text-xs font-medium text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteAreaTarget(a)}
                        className="rounded-lg border border-line p-1.5 text-muted hover:text-brand-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Course Modal */}
      {courseModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Course editor"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {courseForm.id ? `Edit Course: ${courseForm.title}` : "Add New Course"}
              </h2>
              <button
                type="button"
                onClick={() => setCourseModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const res = await saveCourseAction({
                    ...courseForm,
                    universityId: courseForm.universityId ? Number(courseForm.universityId) : null,
                  });
                  setBanner({ type: res.ok ? "success" : "error", text: res.message });
                  if (res.ok) {
                    setCourseModalOpen(false);
                    router.refresh();
                  }
                });
              }}
              className="space-y-4 overflow-y-auto p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Course Title <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={courseForm.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCourseForm((p) => ({
                        ...p,
                        title: val,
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
                    value={courseForm.slug}
                    onChange={(e) => setCourseForm((p) => ({ ...p, slug: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Destination *
                  </label>
                  <select
                    required
                    value={courseForm.destinationId}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, destinationId: Number(e.target.value) }))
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
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Study Level *
                  </label>
                  <select
                    required
                    value={courseForm.studyLevelId}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, studyLevelId: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  >
                    {initialLevels.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Study Area *
                  </label>
                  <select
                    required
                    value={courseForm.studyAreaId}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, studyAreaId: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  >
                    {initialAreas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Partner University (Optional)
                  </label>
                  <select
                    value={courseForm.universityId}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, universityId: e.target.value }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  >
                    <option value="">None / General Destination Course</option>
                    {universities.map((u) => (
                      <option key={u.id} value={String(u.id)}>
                        {u.name} ({u.country})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">Duration</label>
                  <input
                    type="text"
                    value={courseForm.duration}
                    onChange={(e) => setCourseForm((p) => ({ ...p, duration: e.target.value }))}
                    placeholder="e.g. 1 Year / 3 Years"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Intake Months
                  </label>
                  <input
                    type="text"
                    value={courseForm.intakeMonths}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, intakeMonths: e.target.value }))
                    }
                    placeholder="e.g. September, January"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Tuition Note
                  </label>
                  <input
                    type="text"
                    value={courseForm.tuitionNote}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, tuitionNote: e.target.value }))
                    }
                    placeholder="Optional fee note"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Course Description
                </label>
                <textarea
                  rows={3}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <MediaPicker
                key={courseForm.id ?? "course-new"}
                label="Course Card Image (Optional)"
                category="general"
                value={courseForm.imageUrl}
                altValue={courseForm.imageAlt}
                publicIdValue={courseForm.imagePublicId}
                assets={mediaAssets}
                idPrefix="course-modal"
                onChangeUrl={(url) => setCourseForm((p) => ({ ...p, imageUrl: url }))}
                onChangeAlt={(alt) => setCourseForm((p) => ({ ...p, imageAlt: alt }))}
                onChangePublicId={(pid) => setCourseForm((p) => ({ ...p, imagePublicId: pid }))}
                onChangeMedia={({ url, publicId }) =>
                  setCourseForm((p) => ({ ...p, imageUrl: url, imagePublicId: publicId }))
                }
              />

              <div className="grid gap-4 sm:grid-cols-2 items-center">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={courseForm.displayOrder}
                    onChange={(e) =>
                      setCourseForm((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div className="flex gap-5 pt-4">
                  <label className="flex items-center gap-2 text-sm text-navy-deep">
                    <input
                      type="checkbox"
                      checked={courseForm.isFeatured}
                      onChange={(e) =>
                        setCourseForm((p) => ({ ...p, isFeatured: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-line"
                    />
                    <span>Featured</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-navy-deep">
                    <input
                      type="checkbox"
                      checked={courseForm.isActive}
                      onChange={(e) =>
                        setCourseForm((p) => ({ ...p, isActive: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-line"
                    />
                    <span>Active</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-navy px-5 py-2 text-sm font-medium text-white hover:bg-navy-deep"
                >
                  {isPending ? "Saving..." : "Save Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Study Level Modal */}
      {levelModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl">
            <h2 className="!text-lg !font-semibold text-navy-deep mb-4">
              {levelForm.id ? "Edit Study Level" : "Add Study Level"}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const res = await saveStudyLevelAction(levelForm);
                  setBanner({ type: res.ok ? "success" : "error", text: res.message });
                  if (res.ok) {
                    setLevelModalOpen(false);
                    router.refresh();
                  }
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium">Name *</label>
                <input
                  type="text"
                  required
                  value={levelForm.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLevelForm((p) => ({
                      ...p,
                      name: val,
                      slug: p.id ? p.slug : slugify(val),
                    }));
                  }}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Slug *</label>
                  <input
                    type="text"
                    required
                    value={levelForm.slug}
                    onChange={(e) => setLevelForm((p) => ({ ...p, slug: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Short Code *</label>
                  <input
                    type="text"
                    required
                    value={levelForm.shortCode}
                    onChange={(e) => setLevelForm((p) => ({ ...p, shortCode: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Description</label>
                <input
                  type="text"
                  value={levelForm.description}
                  onChange={(e) => setLevelForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setLevelModalOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-navy px-4 py-2 text-sm text-white"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Study Area Modal */}
      {areaModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {areaForm.id ? "Edit Study Area" : "Add Study Area"}
              </h2>
              <button
                type="button"
                onClick={() => setAreaModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const res = await saveStudyAreaAction(areaForm);
                  setBanner({ type: res.ok ? "success" : "error", text: res.message });
                  if (res.ok) {
                    setAreaModalOpen(false);
                    router.refresh();
                  }
                });
              }}
              className="space-y-3 overflow-y-auto p-6"
            >
              <div>
                <label className="mb-1 block text-xs font-medium">Label *</label>
                <input
                  type="text"
                  required
                  value={areaForm.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAreaForm((p) => ({
                      ...p,
                      label: val,
                      slug: p.id ? p.slug : slugify(val),
                    }));
                  }}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Slug *</label>
                  <input
                    type="text"
                    required
                    value={areaForm.slug}
                    onChange={(e) => setAreaForm((p) => ({ ...p, slug: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Icon Key</label>
                  <select
                    value={areaForm.iconName}
                    onChange={(e) => setAreaForm((p) => ({ ...p, iconName: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  >
                    <option value="Briefcase">Briefcase</option>
                    <option value="Cpu">Cpu</option>
                    <option value="BookOpen">BookOpen</option>
                    <option value="FlaskConical">FlaskConical</option>
                    <option value="Palette">Palette</option>
                    <option value="Compass">Compass</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Description *</label>
                <textarea
                  rows={2}
                  required
                  value={areaForm.description}
                  onChange={(e) => setAreaForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                />
              </div>

              <MediaPicker
                key={areaForm.id ?? "area-new"}
                label="Study Area Card Image (Optional)"
                category="general"
                value={areaForm.imageUrl}
                altValue={areaForm.imageAlt}
                publicIdValue={areaForm.imagePublicId}
                assets={mediaAssets}
                idPrefix="study-area-modal"
                onChangeUrl={(url) => setAreaForm((p) => ({ ...p, imageUrl: url }))}
                onChangeAlt={(alt) => setAreaForm((p) => ({ ...p, imageAlt: alt }))}
                onChangePublicId={(pid) => setAreaForm((p) => ({ ...p, imagePublicId: pid }))}
                onChangeMedia={({ url, publicId }) =>
                  setAreaForm((p) => ({ ...p, imageUrl: url, imagePublicId: publicId }))
                }
              />

              <div className="grid grid-cols-2 gap-3 items-center pt-1">
                <div>
                  <label className="mb-1 block text-xs font-medium">Display Order</label>
                  <input
                    type="number"
                    min={0}
                    value={areaForm.displayOrder}
                    onChange={(e) =>
                      setAreaForm((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 pt-4 text-sm text-navy-deep">
                  <input
                    type="checkbox"
                    checked={areaForm.isActive}
                    onChange={(e) => setAreaForm((p) => ({ ...p, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-line"
                  />
                  <span>Active on public site</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setAreaModalOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-navy px-4 py-2 text-sm text-white"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteCourseTarget)}
        title={`Delete course "${deleteCourseTarget?.title}"?`}
        description="This permanently removes the course from the catalog."
        busy={isPending}
        onConfirm={() => {
          if (!deleteCourseTarget) return;
          const id = deleteCourseTarget.id;
          startTransition(async () => {
            const res = await deleteCourseAction(id);
            setBanner({ type: res.ok ? "success" : "error", text: res.message });
            setDeleteCourseTarget(null);
            if (res.ok) router.refresh();
          });
        }}
        onCancel={() => setDeleteCourseTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteLevelTarget)}
        title={`Delete study level "${deleteLevelTarget?.name}"?`}
        description="Levels referenced by existing courses cannot be deleted."
        busy={isPending}
        onConfirm={() => {
          if (!deleteLevelTarget) return;
          const id = deleteLevelTarget.id;
          startTransition(async () => {
            const res = await deleteStudyLevelAction(id);
            setBanner({ type: res.ok ? "success" : "error", text: res.message });
            setDeleteLevelTarget(null);
            if (res.ok) router.refresh();
          });
        }}
        onCancel={() => setDeleteLevelTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteAreaTarget)}
        title={`Delete study area "${deleteAreaTarget?.label}"?`}
        description="Study areas referenced by existing courses cannot be deleted."
        busy={isPending}
        onConfirm={() => {
          if (!deleteAreaTarget?.id) return;
          const id = deleteAreaTarget.id;
          startTransition(async () => {
            const res = await deleteStudyAreaAction(id);
            setBanner({ type: res.ok ? "success" : "error", text: res.message });
            setDeleteAreaTarget(null);
            if (res.ok) router.refresh();
          });
        }}
        onCancel={() => setDeleteAreaTarget(null)}
      />
    </div>
  );
}
