import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllTestimonialsForAdmin } from "@/lib/queries/testimonials";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TestimonialsManager } from "@/components/admin/editors/TestimonialsManager";

async function TestimonialsContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([getAllTestimonialsForAdmin(), listCombinedMediaAssets()]);
  }, "testimonials");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [items, mediaAssets] = res.data;

  return (
    <div>
      <AdminPageHeader
        title="Student Testimonials"
        description="Manage verified student reviews, portrait framing, and display ordering."
        crumbs={[{ label: "Testimonials" }]}
      />
      <TestimonialsManager initialItems={items} mediaAssets={mediaAssets} />
    </div>
  );
}

export default function AdminTestimonialsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading testimonials...
        </div>
      }
    >
      <TestimonialsContent />
    </Suspense>
  );
}
