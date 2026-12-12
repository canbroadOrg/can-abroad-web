import { NextResponse } from "next/server";
import { AdminAuthError, getRequestClientInfo, requireAdminAction } from "@/lib/auth";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  getCloudinaryConfigStatus,
  listCloudinaryResourcesInCanbroad,
} from "@/lib/cloudinary";
import { checkMediaRateLimit } from "@/lib/media-rate-limit";
import { syncCloudinaryResourcesToDb } from "@/lib/queries/media";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function POST() {
  try {
    const admin = await requireAdminAction();
    const { ipAddress } = await getRequestClientInfo();

    const rate = checkMediaRateLimit(`sync:${admin.adminId}:${ipAddress ?? "unknown"}`, 10, 60_000);
    if (rate.limited) {
      return NextResponse.json(
        { ok: false, message: "Please wait a moment before syncing again." },
        {
          status: 429,
          headers: { ...NO_STORE_HEADERS, "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    const status = getCloudinaryConfigStatus();
    if (!status.configured) {
      return NextResponse.json(
        {
          ok: false,
          code: "CLOUDINARY_NOT_CONFIGURED",
          missing: status.missing,
          message: `Cloudinary is not configured. Missing: ${status.missing.join(", ")}.`,
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const resources = await listCloudinaryResourcesInCanbroad(500);
    const syncedCount = await syncCloudinaryResourcesToDb(resources, admin.adminId);
    invalidatePublicCaches([CACHE_TAGS.media], ["/admin/media"], "route");

    return NextResponse.json(
      {
        ok: true,
        syncedCount,
        totalCloudinaryFetched: resources.length,
        message: `Synced ${syncedCount} Cloudinary asset(s) into the Media Library.`,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, message: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      );
    }
    console.error(
      "[api/admin/media/sync] Sync failed:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      {
        ok: false,
        message:
          err instanceof Error
            ? `Cloudinary sync failed: ${err.message}`
            : "Cloudinary sync failed.",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
