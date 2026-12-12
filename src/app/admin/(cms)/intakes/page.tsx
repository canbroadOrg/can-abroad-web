import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllIntakesForAdmin } from "@/lib/queries/intakes";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
import { IntakesManager } from "@/components/admin/editors/IntakesManager";

async function IntakesContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return getAllIntakesForAdmin();
  }, "intakes");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  return <IntakesManager initialItems={res.data} />;
}

export default function AdminIntakesPage() {
  return (
    <div>
      <AdminPageHeader
        title="Destination Intakes"
        description="Configure indicative intake seasons, featured homepage cards, and notes per study destination."
        crumbs={[{ label: "Intakes" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={6} />}>
        <IntakesContent />
      </Suspense>
    </div>
  );
}
