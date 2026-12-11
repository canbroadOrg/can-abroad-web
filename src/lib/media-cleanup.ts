import "server-only";

import { destroyCloudinaryResource, getCloudinaryConfigStatus } from "@/lib/cloudinary";
import {
  deleteMediaAssetByPublicId,
  findMediaAssetReferences,
  getMediaAssetByPublicId,
  resolvePublicIdForImageUrl,
} from "@/lib/queries/media";
import {
  runSafeMediaCleanup,
  type CleanupReplacedMediaInput,
  type CleanupReplacedMediaResult,
  type MediaCleanupDeps,
} from "@/lib/media-cleanup-core";

export type {
  CleanupReplacedMediaInput,
  CleanupReplacedMediaResult,
  MediaCleanupDeps,
};

const defaultDeps: MediaCleanupDeps = {
  resolvePublicId: resolvePublicIdForImageUrl,
  getAssetSecureUrl: async (publicId) => {
    const asset = await getMediaAssetByPublicId(publicId);
    return asset?.secureUrl ?? null;
  },
  findReferences: findMediaAssetReferences,
  isCloudinaryConfigured: () => getCloudinaryConfigStatus().configured,
  destroyCloudinary: destroyCloudinaryResource,
  deleteMediaRow: deleteMediaAssetByPublicId,
};

export async function cleanupReplacedMediaAsset(
  input: CleanupReplacedMediaInput,
  deps: MediaCleanupDeps = defaultDeps,
): Promise<CleanupReplacedMediaResult> {
  return runSafeMediaCleanup(input, deps);
}
