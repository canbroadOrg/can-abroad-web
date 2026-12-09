import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllPageMetadataForAdmin } from "@/lib/queries/pages";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SeoManager } from "@/components/admin/editors/SeoManager";

async function SeoContent() {
  await requireAdmin();
  const [items, mediaAssets] = await Promise.all([
    getAllPageMetadataForAdmin(),
    listCombinedMediaAssets(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="SEO Metadata"
        description="Manage server-rendered page titles, meta descriptions, Open Graph images, and robots indexing per public route."
        crumbs={[{ label: "SEO Metadata" }]}
      />
      <SeoManager initialItems={items} mediaAssets={mediaAssets} />
    </div>
  );
}

export default function AdminSeoPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading SEO metadata...
        </div>
      }
    >
      <SeoContent />
    </Suspense>
  );
}
