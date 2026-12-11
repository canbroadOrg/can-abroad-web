import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllIntakesForAdmin } from "@/lib/queries/intakes";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { IntakesManager } from "@/components/admin/editors/IntakesManager";

async function IntakesContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return getAllIntakesForAdmin();
  }, "intakes");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const items = res.data;

  return (
    <div>
      <AdminPageHeader
        title="Destination Intakes"
        description="Configure indicative intake seasons, featured homepage cards, and notes per study destination."
        crumbs={[{ label: "Intakes" }]}
      />
      <IntakesManager initialItems={items} />
    </div>
  );
}

export default function AdminIntakesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading intakes...
        </div>
      }
    >
      <IntakesContent />
    </Suspense>
  );
}
