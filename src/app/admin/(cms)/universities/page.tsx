import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllPartnerUniversitiesForAdmin } from "@/lib/queries/universities";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { UniversitiesManager } from "@/components/admin/editors/UniversitiesManager";

async function UniversitiesContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([
      getAllPartnerUniversitiesForAdmin(),
      getAllDestinationsForAdmin(),
      listCombinedMediaAssets(),
    ]);
  }, "universities");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [items, destinations, mediaAssets] = res.data;

  return (
    <div>
      <AdminPageHeader
        title="Partner Universities"
        description="Add and manage verified partner universities across CANBROAD study destinations."
        crumbs={[{ label: "Universities" }]}
      />
      <UniversitiesManager
        initialItems={items}
        destinations={destinations}
        mediaAssets={mediaAssets}
      />
    </div>
  );
}

export default function AdminUniversitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading partner universities...
        </div>
      }
    >
      <UniversitiesContent />
    </Suspense>
  );
}
