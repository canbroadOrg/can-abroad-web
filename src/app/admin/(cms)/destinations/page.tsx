import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DestinationsManager } from "@/components/admin/editors/DestinationsManager";

async function DestinationsContent() {
  await requireAdmin();
  const [items, mediaAssets] = await Promise.all([
    getAllDestinationsForAdmin(),
    listCombinedMediaAssets(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Study Destinations"
        description="Manage study countries, facts, SEO, display order, and open the guide editor for full article sections."
        crumbs={[{ label: "Destinations" }]}
      />
      <DestinationsManager initialItems={items} mediaAssets={mediaAssets} />
    </div>
  );
}

export default function AdminDestinationsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading destinations...
        </div>
      }
    >
      <DestinationsContent />
    </Suspense>
  );
}
