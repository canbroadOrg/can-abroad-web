import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllAcceptedStudentsForAdmin } from "@/lib/queries/accepted-students";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AcceptedStudentsManager } from "@/components/admin/editors/AcceptedStudentsManager";

async function AcceptedStudentsContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([getAllAcceptedStudentsForAdmin(), listCombinedMediaAssets()]);
  }, "accepted-students");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [items, mediaAssets] = res.data;

  return (
    <div>
      <AdminPageHeader
        title="Accepted Students"
        description="Manage verified student university acceptance cards displayed on the homepage carousel."
        crumbs={[{ label: "Accepted Students" }]}
      />
      <AcceptedStudentsManager initialItems={items} mediaAssets={mediaAssets} />
    </div>
  );
}

export default function AdminAcceptedStudentsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading accepted students...
        </div>
      }
    >
      <AcceptedStudentsContent />
    </Suspense>
  );
}
