import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllPartnerUniversitiesForAdmin } from "@/lib/queries/universities";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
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
    <UniversitiesManager
      initialItems={items}
      destinations={destinations}
      mediaAssets={mediaAssets}
    />
  );
}

export default function AdminUniversitiesPage() {
  return (
    <div>
      <AdminPageHeader
        title="Partner Universities"
        description="Add and manage verified partner universities across CANBROAD study destinations."
        crumbs={[{ label: "Universities" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={5} />}>
        <UniversitiesContent />
      </Suspense>
    </div>
  );
}
