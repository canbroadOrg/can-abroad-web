export interface CleanupMediaUsageReference {
  entityType: string;
  entityId: number;
  label: string;
  editHref: string;
}

export interface CleanupReplacedMediaInput {
  oldUrl?: string | null;
  oldPublicId?: string | null;
  newUrl?: string | null;
  newPublicId?: string | null;
  contextLabel: string;
}

export type CleanupReplacedMediaResult =
  | { status: "skipped_none" | "skipped_unchanged" | "skipped_unowned" | "skipped_not_configured" }
  | { status: "skipped_in_use"; publicId: string; referenceCount: number }
  | { status: "deleted"; publicId: string }
  | { status: "failed"; publicId: string; error: string };

export interface MediaCleanupDeps {
  resolvePublicId: (
    url: string | null | undefined,
    explicitPublicId?: string | null,
  ) => Promise<string | null>;
  getAssetSecureUrl: (publicId: string) => Promise<string | null>;
  findReferences: (input: {
    secureUrl: string;
    publicId: string;
  }) => Promise<CleanupMediaUsageReference[]>;
  isCloudinaryConfigured: () => boolean;
  destroyCloudinary: (publicId: string) => Promise<{ ok: boolean; result: string }>;
  deleteMediaRow: (publicId: string) => Promise<void>;
}

const CLOUDINARY_ROOT_FOLDER = "canbroad";

/**
 * Safely cleans up an old Cloudinary asset ONLY after a CMS record update or deletion
 * has succeeded and we have verified no other CMS record references the old asset.
 * Never throws; logs cleanup failures so they can be retried without invalidating the saved record.
 */
export async function runSafeMediaCleanup(
  input: CleanupReplacedMediaInput,
  deps: MediaCleanupDeps,
): Promise<CleanupReplacedMediaResult> {
  const oldUrl = (input.oldUrl ?? "").trim();
  const oldPidInput = (input.oldPublicId ?? "").trim();
  const newUrl = (input.newUrl ?? "").trim();
  const newPidInput = (input.newPublicId ?? "").trim();

  if (!oldUrl && !oldPidInput) {
    return { status: "skipped_none" };
  }

  if (oldUrl && newUrl && oldUrl === newUrl) {
    return { status: "skipped_unchanged" };
  }
  if (oldPidInput && newPidInput && oldPidInput === newPidInput) {
    return { status: "skipped_unchanged" };
  }

  let targetPublicId = oldPidInput || null;
  if (!targetPublicId && oldUrl) {
    try {
      targetPublicId = await deps.resolvePublicId(oldUrl, null);
    } catch (err) {
      console.error(
        `[media-cleanup] Failed to resolve old publicId for ${input.contextLabel}:`,
        err instanceof Error ? err.message : String(err),
      );
      return { status: "skipped_unowned" };
    }
  }

  if (!targetPublicId || !targetPublicId.startsWith(`${CLOUDINARY_ROOT_FOLDER}/`)) {
    return { status: "skipped_unowned" };
  }

  if (newPidInput && targetPublicId === newPidInput) {
    return { status: "skipped_unchanged" };
  }

  try {
    const lookupUrl = oldUrl || (await deps.getAssetSecureUrl(targetPublicId)) || "";
    const references = await deps.findReferences({
      secureUrl: lookupUrl,
      publicId: targetPublicId,
    });

    if (references.length > 0) {
      return {
        status: "skipped_in_use",
        publicId: targetPublicId,
        referenceCount: references.length,
      };
    }

    if (!deps.isCloudinaryConfigured()) {
      console.warn(
        `[media-cleanup] Skipped deleting unused asset "${targetPublicId}" (${input.contextLabel}): Cloudinary credentials not configured.`,
      );
      return { status: "skipped_not_configured" };
    }

    const destroyRes = await deps.destroyCloudinary(targetPublicId);
    if (!destroyRes.ok) {
      const errMsg = `Cloudinary returned "${destroyRes.result}"`;
      console.error(
        `[media-cleanup] Failed to delete unused asset "${targetPublicId}" (${input.contextLabel}): ${errMsg}`,
      );
      return { status: "failed", publicId: targetPublicId, error: errMsg };
    }

    await deps.deleteMediaRow(targetPublicId);
    return { status: "deleted", publicId: targetPublicId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      `[media-cleanup] Unexpected error cleaning up "${targetPublicId}" (${input.contextLabel}): ${msg}`,
    );
    return { status: "failed", publicId: targetPublicId, error: msg };
  }
}
