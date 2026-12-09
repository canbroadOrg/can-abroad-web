import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllServicesForAdmin } from "@/lib/queries/services";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ServicesManager } from "@/components/admin/editors/ServicesManager";

async function ServicesContent() {
  await requireAdmin();
  const [services, mediaAssets] = await Promise.all([
    getAllServicesForAdmin(),
    listCombinedMediaAssets(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Services & Highlights"
        description="Manage CANBROAD's core study abroad services and bullet highlights shown on service detail pages."
        crumbs={[{ label: "Services" }]}
      />
      <ServicesManager initialServices={services} mediaAssets={mediaAssets} />
    </div>
  );
}

export default function AdminServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading services...
        </div>
      }
    >
      <ServicesContent />
    </Suspense>
  );
}
