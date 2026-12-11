import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { listEnquiriesForAdmin } from "@/lib/queries/enquiries";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EnquiriesManager } from "@/components/admin/editors/EnquiriesManager";

async function EnquiriesContent({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    destination?: string;
    page?: string;
  }>;
}) {
  const resolved = await searchParams;
  const search = (resolved.search ?? "").trim();
  const status = (resolved.status ?? "all").trim() || "all";
  const destination = (resolved.destination ?? "all").trim() || "all";
  const parsedPage = Number.parseInt(resolved.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([
      listEnquiriesForAdmin({
        search: search || undefined,
        status,
        destination,
        page,
        pageSize: 20,
      }),
      getAllDestinationsForAdmin(),
    ]);
  }, "enquiries");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [data, destinations] = res.data;

  return (
    <div>
      <AdminPageHeader
        title="Student Enquiries"
        description="Search, filter, update status, and record private counsellor notes for incoming website leads."
        crumbs={[{ label: "Student Enquiries" }]}
      />
      <EnquiriesManager
        initialData={data}
        destinations={destinations}
        currentFilters={{ search, status, destination }}
      />
    </div>
  );
}

export default function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    destination?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading student enquiries...
        </div>
      }
    >
      <EnquiriesContent searchParams={searchParams} />
    </Suspense>
  );
}
