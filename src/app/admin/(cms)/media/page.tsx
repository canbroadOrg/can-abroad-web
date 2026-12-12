import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getCloudinaryConfigStatus } from "@/lib/cloudinary";
import { listLocalMediaAssets } from "@/lib/media-library";
import { listMediaAssetsForAdmin } from "@/lib/queries/media";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminMediaSkeleton } from "@/components/admin/AdminSkeletons";
import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";

async function MediaLibraryContent() {
  const cloudinaryStatus = getCloudinaryConfigStatus();

  const res = await loadAdminData(async () => {
    await requireAdmin();

    const [mediaResult, localAssets] = await Promise.all([
      listMediaAssetsForAdmin({ sort: "newest", page: 1, pageSize: 24 }),
      listLocalMediaAssets(),
    ]);

    return { syncWarning: null as string | null, mediaResult, localAssets };
  }, "media");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const { syncWarning, mediaResult, localAssets } = res.data;

  return (
    <MediaLibraryManager
      initialItems={mediaResult.items}
      initialTotal={mediaResult.total}
      initialTotalPages={mediaResult.totalPages}
      localAssets={localAssets}
      cloudinaryConfigured={cloudinaryStatus.configured}
      cloudinaryMissing={cloudinaryStatus.missing}
      cloudinaryCloudName={cloudinaryStatus.cloudName}
      initialSyncWarning={syncWarning}
    />
  );
}

export default function AdminMediaPage() {
  return (
    <div>
      <AdminPageHeader
        title="Media Library"
        description="Upload, preview, search, organize, and safely manage Cloudinary and local project images across CANBROAD."
        crumbs={[{ label: "Media Library" }]}
      />
      <Suspense fallback={<AdminMediaSkeleton />}>
        <MediaLibraryContent />
      </Suspense>
    </div>
  );
}
