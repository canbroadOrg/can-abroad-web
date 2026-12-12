import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
import { DestinationsManager } from "@/components/admin/editors/DestinationsManager";

async function DestinationsContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([getAllDestinationsForAdmin(), listCombinedMediaAssets()]);
  }, "destinations");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [items, mediaAssets] = res.data;

  return <DestinationsManager initialItems={items} mediaAssets={mediaAssets} />;
}

export default function AdminDestinationsPage() {
  return (
    <div>
      <AdminPageHeader
        title="Study Destinations"
        description="Manage study countries, facts, SEO, display order, and open the guide editor for full article sections."
        crumbs={[{ label: "Destinations" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={6} />}>
        <DestinationsContent />
      </Suspense>
    </div>
  );
}
