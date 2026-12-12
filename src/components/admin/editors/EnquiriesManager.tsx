"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Mail,
  Phone,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { Destination, EnquiryRecord, EnquiryStatus } from "@/types";
import { deleteEnquiryAction, updateEnquiryAction } from "@/app/admin/actions/enquiries";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { StatusBanner, type AdminBannerMessage } from "@/components/admin/StatusBanner";
import { useAdminClientCache, type EnquiriesPageResult } from "@/components/admin/AdminClientCache";
import { AdminTableRowsSkeleton } from "@/components/admin/AdminSkeletons";

function buildEnquiriesCacheKey(
  search: string,
  status: string,
  destination: string,
  page: number,
): string {
  return `${search.trim().toLowerCase()}|${status}|${destination}|${page}`;
}

interface EnquiriesManagerProps {
  initialData: {
    items: EnquiryRecord[];
    total: number;
    page: number;
    pageSize: number;
  };
  destinations: Destination[];
  currentFilters: {
    search: string;
    status: string;
    destination: string;
  };
}

const STATUS_META: Record<EnquiryStatus, { label: string; className: string }> = {
  new: { label: "New", className: "bg-brand-red/10 text-brand-red-dark" },
  contacted: { label: "Contacted", className: "bg-blue-50 text-blue-700" },
  in_progress: { label: "In Progress", className: "bg-amber-50 text-amber-800" },
  closed: { label: "Closed", className: "bg-emerald-50 text-emerald-700" },
  spam: { label: "Spam", className: "bg-slate-100 text-slate-600" },
};

function formatDateTime(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EnquiriesManager({
  initialData,
  destinations,
  currentFilters,
}: EnquiriesManagerProps) {
  const router = useRouter();
  const adminCache = useAdminClientCache();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<AdminBannerMessage | null>(null);
  const [data, setData] = useState<EnquiriesPageResult>(initialData);
  const [loadingPage, setLoadingPage] = useState(false);

  const [searchInput, setSearchInput] = useState(currentFilters.search);
  const [statusFilter, setStatusFilter] = useState(currentFilters.status);
  const [destFilter, setDestFilter] = useState(currentFilters.destination);

  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>("new");
  const [editNotes, setEditNotes] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<EnquiryRecord | null>(null);

  useEffect(() => {
    const initialKey = buildEnquiriesCacheKey(
      currentFilters.search,
      currentFilters.status,
      currentFilters.destination,
      initialData.page,
    );
    adminCache?.seedEnquiriesPage(initialKey, initialData);
  }, [adminCache, currentFilters.destination, currentFilters.search, currentFilters.status, initialData]);

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  const buildFilterQuery = (next: {
    search?: string;
    status?: string;
    destination?: string;
    page?: number;
  }) => {
    const params = new URLSearchParams();
    const s = next.search !== undefined ? next.search : searchInput;
    const st = next.status !== undefined ? next.status : statusFilter;
    const dest = next.destination !== undefined ? next.destination : destFilter;
    const p = next.page ?? 1;

    if (s.trim()) params.set("search", s.trim());
    if (st && st !== "all") params.set("status", st);
    if (dest && dest !== "all") params.set("destination", dest);
    if (p > 1) params.set("page", String(p));

    return {
      qs: params.toString(),
      cacheKey: buildEnquiriesCacheKey(s, st || "all", dest || "all", p),
    };
  };

  const pushFilterUrl = (
    next: {
      search?: string;
      status?: string;
      destination?: string;
      page?: number;
    },
    force = false,
  ) => {
    const { qs, cacheKey } = buildFilterQuery(next);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", qs ? `/admin/enquiries?${qs}` : "/admin/enquiries");
    }

    if (!force) {
      const cached = adminCache?.getEnquiriesPage(cacheKey);
      if (cached) {
        setData(cached);
        return;
      }
    }

    if (adminCache) {
      setLoadingPage(true);
      void adminCache
        .fetchEnquiriesPage(cacheKey, qs, { force })
        .then((nextData) => {
          setData(nextData);
        })
        .catch((err) => {
          setBanner({
            type: "error",
            text: err instanceof Error ? err.message : "Failed to load enquiries.",
          });
        })
        .finally(() => {
          setLoadingPage(false);
        });
      return;
    }

    router.push(qs ? `/admin/enquiries?${qs}` : "/admin/enquiries");
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushFilterUrl({ page: 1 });
  };

  const openDetail = (item: EnquiryRecord) => {
    setSelected(item);
    setEditStatus(item.status);
    setEditNotes(item.adminNotes ?? "");
  };

  const handleSaveEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    startTransition(async () => {
      const res = await updateEnquiryAction({
        id: selected.id,
        status: editStatus,
        adminNotes: editNotes,
      });
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setSelected(null);
        adminCache?.invalidateEnquiriesCache();
        pushFilterUrl({ page: data.page }, true);
        router.refresh();
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteEnquiryAction(deleteTarget.id);
      setBanner({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setDeleteTarget(null);
        if (selected?.id === deleteTarget.id) setSelected(null);
        adminCache?.invalidateEnquiriesCache();
        pushFilterUrl(
          { page: data.items.length === 1 && data.page > 1 ? data.page - 1 : data.page },
          true,
        );
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      <StatusBanner message={banner} onDismiss={() => setBanner(null)} />

      {/* Search & Filter Bar */}
      <form
        onSubmit={handleFilterSubmit}
        className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs md:grid-cols-12"
      >
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email or phone..."
            className="w-full rounded-xl border border-line py-2.5 pr-3 pl-9 text-sm outline-none focus:border-navy"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              pushFilterUrl({ status: e.target.value, page: 1 });
            }}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-navy"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="in_progress">In Progress</option>
            <option value="closed">Closed</option>
            <option value="spam">Spam</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by destination"
            value={destFilter}
            onChange={(e) => {
              setDestFilter(e.target.value);
              pushFilterUrl({ destination: e.target.value, page: 1 });
            }}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-navy"
          >
            <option value="all">All Destinations</option>
            {destinations.map((d) => (
              <option key={d.slug} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 md:col-span-1">
          <button
            type="submit"
            className="w-full rounded-xl bg-navy px-3 py-2.5 text-sm font-semibold text-white hover:bg-navy-deep"
          >
            Go
          </button>
        </div>
      </form>

      {/* Results Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Destination & Level</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loadingPage ? (
                <AdminTableRowsSkeleton rows={6} />
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">
                    No student enquiries match the current filter.
                  </td>
                </tr>
              ) : (
                data.items.map((item) => {
                  const statusInfo = STATUS_META[item.status] ?? STATUS_META.new;
                  return (
                    <tr key={item.id} className="hover:bg-surface/40">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-navy-deep">{item.fullName}</div>
                        <div className="text-xs text-muted">{item.email}</div>
                        <div className="text-xs text-body">{item.phone}</div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-navy-deep">
                          {item.destinationName || "Not specified"}
                        </div>
                        <div className="text-xs text-muted">
                          {item.studyLevel || "Level not specified"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted whitespace-nowrap">
                        {item.sourcePage}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted whitespace-nowrap">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDetail(item)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-deep"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Manage
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete enquiry from ${item.fullName}`}
                            className="rounded-xl border border-line p-1.5 text-muted hover:border-brand-red/40 hover:text-brand-red"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/40 px-4 py-3 text-xs text-muted">
          <span>
            Showing {data.items.length} of {data.total} enquiries (Page{" "}
            {data.page} of {totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={data.page <= 1}
              onClick={() => pushFilterUrl({ page: data.page - 1 })}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 font-medium text-navy-deep hover:bg-surface disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={data.page >= totalPages}
              onClick={() => pushFilterUrl({ page: data.page + 1 })}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 font-medium text-navy-deep hover:bg-surface disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Enquiry Detail Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="enquiry-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-brand-red uppercase">
                  Enquiry #{selected.id}
                </p>
                <h2 id="enquiry-detail-title" className="!text-lg !font-semibold text-navy-deep">
                  {selected.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close enquiry drawer"
                className="rounded-lg p-1.5 text-muted hover:bg-surface"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEnquiry} className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid gap-4 rounded-xl border border-line bg-surface/50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted">Email</p>
                  <a
                    href={`mailto:${selected.email}`}
                    className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-navy hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {selected.email}
                  </a>
                </div>
                <div>
                  <p className="text-xs text-muted">Phone</p>
                  <a
                    href={`tel:${selected.phone.replace(/[^\d+]/g, "")}`}
                    className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-navy hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {selected.phone}
                  </a>
                </div>
                <div>
                  <p className="text-xs text-muted">Preferred Destination</p>
                  <p className="mt-0.5 text-sm font-medium text-navy-deep">
                    {selected.destinationName || "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Study Level</p>
                  <p className="mt-0.5 text-sm font-medium text-navy-deep">
                    {selected.studyLevel || "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Submitted From</p>
                  <p className="mt-0.5 text-xs font-medium text-body">{selected.sourcePage}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Submitted At</p>
                  <p className="mt-0.5 text-xs font-medium text-body">
                    {formatDateTime(selected.createdAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-1 text-sm font-medium text-navy-deep">Student Message</p>
                <div className="rounded-xl border border-line bg-white p-3.5 text-sm whitespace-pre-wrap text-body">
                  {selected.message || "No additional message provided."}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-navy-deep">
                    Lead Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
                    className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="in_progress">In Progress</option>
                    <option value="closed">Closed</option>
                    <option value="spam">Spam</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-navy-deep">
                  Internal Counsellor Notes (Private)
                </label>
                <textarea
                  rows={4}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Record call outcomes, follow-up dates, or shortlisting notes..."
                  className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-navy"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setDeleteTarget(selected)}
                  className="rounded-xl border border-brand-red/30 px-4 py-2 text-sm font-medium text-brand-red hover:bg-brand-red/5"
                >
                  Delete Enquiry
                </button>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setSelected(null)}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-body hover:bg-surface"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-xl bg-brand-red px-5 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
                  >
                    {isPending ? "Saving..." : "Save Enquiry"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Student Enquiry"
        description={`Are you sure you want to permanently delete the enquiry from "${deleteTarget?.fullName}"? This cannot be undone.`}
        confirmLabel="Delete Enquiry"
        busy={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
