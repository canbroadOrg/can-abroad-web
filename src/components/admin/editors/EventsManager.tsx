"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Edit3, Eye, EyeOff, Plus, Star, Trash2, X } from "lucide-react";
import type { Destination, EventItem } from "@/types";
import type { MediaAssetItem } from "@/lib/media-library";
import { slugify } from "@/lib/admin-validation";
import {
  deleteEventAction,
  saveEventAction,
  toggleEventFieldAction,
} from "@/app/admin/actions/events";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";

interface EventsManagerProps {
  initialItems: EventItem[];
  destinations: Destination[];
  mediaAssets: MediaAssetItem[];
}

export function EventsManager({
  initialItems,
  destinations,
  mediaAssets,
}: EventsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [formState, setFormState] = useState({
    id: undefined as number | undefined,
    title: "",
    slug: "",
    eventType: "Counselling Fair",
    eventDate: "",
    endDate: "",
    dateLabel: "",
    location: "",
    mode: "In-Person",
    destinationId: "",
    description: "",
    imageUrl: "",
    imageAlt: "",
    imagePublicId: null as string | null,
    registrationUrl: "",
    isFeatured: false,
    isActive: true,
    displayOrder: initialItems.length + 1,
  });

  const openCreate = () => {
    setFormState({
      id: undefined,
      title: "",
      slug: "",
      eventType: "Counselling Fair",
      eventDate: "",
      endDate: "",
      dateLabel: "",
      location: "",
      mode: "In-Person",
      destinationId: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      imagePublicId: null,
      registrationUrl: "",
      isFeatured: false,
      isActive: true,
      displayOrder: initialItems.length + 1,
    });
    setFormOpen(true);
  };

  const openEdit = (ev: EventItem) => {
    setFormState({
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      eventType: ev.eventType ?? "Counselling Fair",
      eventDate: ev.eventDateIso ? ev.eventDateIso.slice(0, 16) : "",
      endDate: ev.endDateIso ? ev.endDateIso.slice(0, 16) : "",
      dateLabel: ev.date,
      location: ev.location,
      mode: ev.mode ?? "In-Person",
      destinationId: ev.destinationId ? String(ev.destinationId) : "",
      description: ev.description,
      imageUrl: ev.image?.src ?? "",
      imageAlt: ev.image?.alt ?? "",
      imagePublicId: ev.image?.publicId ?? null,
      registrationUrl: ev.registrationUrl ?? "",
      isFeatured: Boolean(ev.isFeatured),
      isActive: ev.isActive ?? true,
      displayOrder: ev.displayOrder ?? 1,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveEventAction({
        ...formState,
        destinationId: formState.destinationId ? Number(formState.destinationId) : null,
      });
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
          Managing {initialItems.length} events. When empty or inactive, the website shows CANBROAD&rsquo;s 1-on-1 counselling booking card.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-brand-red-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Event
        </button>
      </div>

      {initialItems.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center shadow-xs">
          <CalendarDays className="mx-auto h-10 w-10 text-muted/60" aria-hidden="true" />
          <h2 className="mt-3 !text-lg !font-semibold text-navy-deep">
            No Public Events Scheduled
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            No events are currently scheduled (zero fictional events were seeded). Create an event
            when CANBROAD schedules a seminar, spot-admission drive, or webinar.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Schedule Event
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Date &amp; Mode</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {initialItems.map((ev) => {
                  const id = ev.id!;
                  return (
                    <tr key={id} className="hover:bg-surface/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {ev.image?.src ? (
                            <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={ev.image.src}
                                alt={ev.image.alt}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : null}
                          <div>
                            <p className="font-medium text-navy-deep">{ev.title}</p>
                            <p className="text-xs text-muted">
                              {ev.eventType}
                              {ev.destinationName ? ` · ${ev.destinationName}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-body">
                        <p>{ev.date}</p>
                        <p className="text-muted">{ev.mode}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-body">{ev.location}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              startTransition(async () => {
                                const res = await toggleEventFieldAction(id, "is_active");
                                setBanner({ type: res.ok ? "success" : "error", text: res.message });
                                if (res.ok) router.refresh();
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              ev.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            {ev.isActive ? (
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
                                const res = await toggleEventFieldAction(id, "is_featured");
                                setBanner({ type: res.ok ? "success" : "error", text: res.message });
                                if (res.ok) router.refresh();
                              })
                            }
                            aria-label="Toggle featured"
                            className={`rounded p-1 ${
                              ev.isFeatured ? "text-amber-500" : "text-slate-300"
                            }`}
                          >
                            <Star
                              className={`h-4 w-4 ${ev.isFeatured ? "fill-amber-400" : ""}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(ev)}
                            className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            aria-label={`Delete ${ev.title}`}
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
          aria-label="Event editor"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                {formState.id ? `Edit Event: ${formState.title}` : "Schedule New Event"}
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
                    Event Title <span className="text-brand-red">*</span>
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
                    Event Date &amp; Time <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formState.eventDate}
                    onChange={(e) => setFormState((p) => ({ ...p, eventDate: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Event Type
                  </label>
                  <input
                    type="text"
                    value={formState.eventType}
                    onChange={(e) => setFormState((p) => ({ ...p, eventType: e.target.value }))}
                    placeholder="e.g. Counselling Fair / Webinar"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">Mode</label>
                  <select
                    value={formState.mode}
                    onChange={(e) => setFormState((p) => ({ ...p, mode: e.target.value }))}
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  >
                    <option value="In-Person">In-Person</option>
                    <option value="Online">Online</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Location <span className="text-brand-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.location}
                    onChange={(e) => setFormState((p) => ({ ...p, location: e.target.value }))}
                    placeholder="Calicut Office / Zoom"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-navy-deep">
                    Related Destination (Optional)
                  </label>
                  <select
                    value={formState.destinationId}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, destinationId: e.target.value }))
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                  >
                    <option value="">General / All Destinations</option>
                    {destinations.map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Registration URL (Optional)
                </label>
                <input
                  type="url"
                  value={formState.registrationUrl}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, registrationUrl: e.target.value }))
                  }
                  placeholder="https://..."
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Description <span className="text-brand-red">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={formState.description}
                  onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <MediaPicker
                key={formState.id ?? "event-new"}
                label="Event Cover Image (Optional)"
                category="events"
                value={formState.imageUrl}
                altValue={formState.imageAlt}
                publicIdValue={formState.imagePublicId}
                assets={mediaAssets}
                required={false}
                idPrefix="event-modal"
                onChangeUrl={(url) => setFormState((p) => ({ ...p, imageUrl: url }))}
                onChangeAlt={(alt) => setFormState((p) => ({ ...p, imageAlt: alt }))}
                onChangePublicId={(pid) => setFormState((p) => ({ ...p, imagePublicId: pid }))}
                onChangeMedia={({ url, publicId }) =>
                  setFormState((p) => ({ ...p, imageUrl: url, imagePublicId: publicId }))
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
                  <span>Featured on Homepage</span>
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
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-navy px-5 py-2 text-sm font-medium text-white hover:bg-navy-deep"
                >
                  {isPending ? "Saving..." : "Save Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete event "${deleteTarget?.title}"?`}
        description="This permanently deletes the event record from the database."
        busy={isPending}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          const id = deleteTarget.id;
          startTransition(async () => {
            const res = await deleteEventAction(id);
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
