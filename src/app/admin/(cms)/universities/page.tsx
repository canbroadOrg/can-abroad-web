import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllPartnerUniversitiesForAdmin } from "@/lib/queries/universities";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { UniversitiesManager } from "@/components/admin/editors/UniversitiesManager";

async function UniversitiesContent() {
  await requireAdmin();
  const [items, destinations, mediaAssets] = await Promise.all([
    getAllPartnerUniversitiesForAdmin(),
    getAllDestinationsForAdmin(),
    listCombinedMediaAssets(),
  ]);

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
