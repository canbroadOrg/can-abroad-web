import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import {
  getCloudinaryConfigStatus,
  listCloudinaryResourcesInCanbroad,
} from "@/lib/cloudinary";
import { listLocalMediaAssets } from "@/lib/media-library";
import {
  listMediaAssetsForAdmin,
  syncCloudinaryResourcesToDb,
} from "@/lib/queries/media";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MediaLibraryManager } from "@/components/admin/MediaLibraryManager";

async function MediaLibraryContent() {
  const admin = await requireAdmin();
  const cloudinaryStatus = getCloudinaryConfigStatus();

  let syncWarning: string | null = null;
  if (cloudinaryStatus.configured) {
    try {
      const resources = await listCloudinaryResourcesInCanbroad(500);
      await syncCloudinaryResourcesToDb(resources, admin.adminId);
    } catch (err) {
      syncWarning =
        err instanceof Error
          ? `Could not sync from Cloudinary Admin API: ${err.message}`
          : "Could not sync from Cloudinary Admin API.";
    }
  }

  const [mediaResult, localAssets] = await Promise.all([
    listMediaAssetsForAdmin({ sort: "newest", page: 1, pageSize: 24 }),
    listLocalMediaAssets(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Media Library"
        description="Upload, preview, search, organize, and safely manage Cloudinary and local project images across CANBROAD."
        crumbs={[{ label: "Media Library" }]}
      />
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
    </div>
  );
}

export default function AdminMediaPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading media library...
        </div>
      }
    >
      <MediaLibraryContent />
    </Suspense>
  );
}
