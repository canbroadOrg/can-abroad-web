import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllPageMetadataForAdmin, getPageSectionsForAdmin } from "@/lib/queries/pages";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { PagesManager } from "@/components/admin/editors/PagesManager";

async function PagesContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const resolved = await searchParams;

  const res = await loadAdminData(async () => {
    await requireAdmin();
    const [pages, mediaAssets] = await Promise.all([
      getAllPageMetadataForAdmin(),
      listCombinedMediaAssets(),
    ]);

    const validKeys = new Set(pages.map((p) => p.pageKey));
    const selectedKey =
      resolved.page && validKeys.has(resolved.page) ? resolved.page : pages[0]?.pageKey ?? "home";

    const sections = await getPageSectionsForAdmin(selectedKey);
    return { pages, mediaAssets, selectedKey, sections };
  }, "pages");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const { pages, mediaAssets, selectedKey, sections } = res.data;

  return (
    <div>
      <AdminPageHeader
        title="Page Content Management"
        description="Edit headlines, copy, CTAs, images, visibility, and order for every public page section."
        crumbs={[{ label: "Page Content" }]}
      />
      <PagesManager
        pages={pages}
        selectedPageKey={selectedKey}
        sections={sections}
        mediaAssets={mediaAssets}
      />
    </div>
  );
}

export default function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading page content...
        </div>
      }
    >
      <PagesContent searchParams={searchParams} />
    </Suspense>
  );
}
