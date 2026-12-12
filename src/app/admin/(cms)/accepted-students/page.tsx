import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllAcceptedStudentsForAdmin } from "@/lib/queries/accepted-students";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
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

  return <AcceptedStudentsManager initialItems={items} mediaAssets={mediaAssets} />;
}

export default function AdminAcceptedStudentsPage() {
  return (
    <div>
      <AdminPageHeader
        title="Accepted Students"
        description="Manage verified student university acceptance cards displayed on the homepage carousel."
        crumbs={[{ label: "Accepted Students" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={5} />}>
        <AcceptedStudentsContent />
      </Suspense>
    </div>
  );
}
