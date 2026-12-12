import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllServicesForAdmin } from "@/lib/queries/services";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
import { ServicesManager } from "@/components/admin/editors/ServicesManager";

async function ServicesContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([getAllServicesForAdmin(), listCombinedMediaAssets()]);
  }, "services");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [services, mediaAssets] = res.data;

  return <ServicesManager initialServices={services} mediaAssets={mediaAssets} />;
}

export default function AdminServicesPage() {
  return (
    <div>
      <AdminPageHeader
        title="Services & Highlights"
        description="Manage CANBROAD's core study abroad services and bullet highlights shown on service detail pages."
        crumbs={[{ label: "Services" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={5} />}>
        <ServicesContent />
      </Suspense>
    </div>
  );
}
