"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Edit3, Eye, EyeOff, Star, X } from "lucide-react";
import type { IntakeInfo } from "@/types";
import {
  moveIntakeOrderAction,
  saveIntakeAction,
  toggleIntakeFieldAction,
} from "@/app/admin/actions/intakes";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";

export function IntakesManager({ initialItems }: { initialItems: IntakeInfo[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [editing, setEditing] = useState<IntakeInfo | null>(null);

  const [formState, setFormState] = useState({
    seasons: "",
    notes: "",
    disclaimer: "",
    isFeatured: false,
    isActive: true,
    displayOrder: 1,
  });

  const openEdit = (item: IntakeInfo) => {
    setEditing(item);
    setFormState({
      seasons: item.seasons,
      notes: item.notes ?? "",
      disclaimer: item.disclaimer ?? "",
      isFeatured: Boolean(item.isFeatured),
      isActive: Boolean(item.isActive ?? true),
      displayOrder: item.displayOrder ?? 1,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.id || !editing.destinationId) return;
    startTransition(async () => {
      const res = await saveIntakeAction({
        id: editing.id,
        destinationId: editing.destinationId!,
        ...formState,
      });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setEditing(null);
        router.refresh();
      }
    });
  };

  return (
    <div>
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Destination</th>
                <th className="px-4 py-3 font-medium">Intake Seasons</th>
                <th className="px-4 py-3 font-medium">Homepage Featured</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {initialItems.map((item, idx) => {
                const intakeId = item.id!;
                return (
                  <tr key={intakeId} className="hover:bg-surface/40">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <span className="w-6 text-xs font-semibold text-muted">
                          #{item.displayOrder}
                        </span>
                        <button
                          type="button"
                          disabled={isPending || idx === 0}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await moveIntakeOrderAction(intakeId, "up");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          aria-label="Move up"
                          className="rounded p-1 text-muted hover:text-navy disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending || idx === initialItems.length - 1}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await moveIntakeOrderAction(intakeId, "down");
                              setBanner({ type: res.ok ? "success" : "error", text: res.message });
                              if (res.ok) router.refresh();
                            })
                          }
                          aria-label="Move down"
                          className="rounded-lg p-1 text-muted hover:text-navy disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-deep">
                      {item.destinationName}
                    </td>
                    <td className="px-4 py-3 text-body">{item.seasons}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await toggleIntakeFieldAction(intakeId, "is_featured");
                            setBanner({ type: res.ok ? "success" : "error", text: res.message });
                            if (res.ok) router.refresh();
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          item.isFeatured
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-line bg-white text-muted"
                        }`}
                      >
                        <Star
                          className={`h-3 w-3 ${item.isFeatured ? "fill-amber-400 text-amber-500" : ""}`}
                          aria-hidden="true"
                        />
                        {item.isFeatured ? "Featured" : "Standard"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await toggleIntakeFieldAction(intakeId, "is_active");
                            setBanner({ type: res.ok ? "success" : "error", text: res.message });
                            if (res.ok) router.refresh();
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          item.isActive
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.isActive ? (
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
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-deep"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit intake"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="!text-lg !font-semibold text-navy-deep">
                Edit Intake: {editing.destinationName}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Intake Seasons <span className="text-brand-red">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formState.seasons}
                  onChange={(e) => setFormState((p) => ({ ...p, seasons: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formState.notes}
                  onChange={(e) => setFormState((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-navy-deep">
                  Disclaimer Text
                </label>
                <textarea
                  rows={2}
                  value={formState.disclaimer}
                  onChange={(e) => setFormState((p) => ({ ...p, disclaimer: e.target.value }))}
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
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-line"
                  />
                  <span>Active</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body hover:bg-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-navy px-5 py-2 text-sm font-medium text-white hover:bg-navy-deep disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save Intake"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
