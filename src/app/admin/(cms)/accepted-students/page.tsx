import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllAcceptedStudentsForAdmin } from "@/lib/queries/accepted-students";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AcceptedStudentsManager } from "@/components/admin/editors/AcceptedStudentsManager";

async function AcceptedStudentsContent() {
  await requireAdmin();
  const [items, mediaAssets] = await Promise.all([
    getAllAcceptedStudentsForAdmin(),
    listCombinedMediaAssets(),
  ]);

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
