import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllPageMetadataForAdmin } from "@/lib/queries/pages";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
import { SeoManager } from "@/components/admin/editors/SeoManager";

async function SeoContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([
      getAllPageMetadataForAdmin(),
      listCombinedMediaAssets(),
      getPublicSiteSettings(),
    ]);
  }, "seo");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [items, mediaAssets, settingsRes] = res.data;

  return (
    <SeoManager
      initialItems={items}
      mediaAssets={mediaAssets}
      siteUrl={settingsRes.data?.siteUrl}
    />
  );
}

export default function AdminSeoPage() {
  return (
    <div>
      <AdminPageHeader
        title="SEO Metadata"
        description="Manage server-rendered page titles, meta descriptions, Open Graph images, and robots indexing per public route."
        crumbs={[{ label: "SEO Metadata" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={6} />}>
        <SeoContent />
      </Suspense>
    </div>
  );
}
