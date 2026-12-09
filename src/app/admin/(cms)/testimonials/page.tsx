import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllTestimonialsForAdmin } from "@/lib/queries/testimonials";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TestimonialsManager } from "@/components/admin/editors/TestimonialsManager";

async function TestimonialsContent() {
  await requireAdmin();
  const [items, mediaAssets] = await Promise.all([
    getAllTestimonialsForAdmin(),
    listCombinedMediaAssets(),
  ]);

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
