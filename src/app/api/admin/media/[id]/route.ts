import { connection, NextResponse, type NextRequest } from "next/server";
import { parsePositiveInt } from "@/lib/admin-validation";
import { AdminAuthError, getRequestClientInfo, requireAdminAction } from "@/lib/auth";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import { destroyCloudinaryResource, getCloudinaryConfigStatus } from "@/lib/cloudinary";
import { checkMediaRateLimit } from "@/lib/media-rate-limit";
import {
  deleteMediaAssetById,
  getMediaAssetById,
} from "@/lib/queries/media";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    await requireAdminAction();
    const { id } = await context.params;
    const assetId = parsePositiveInt(id);
    if (!assetId) {
      return NextResponse.json(
        { ok: false, message: "Invalid media asset ID." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const asset = await getMediaAssetById(assetId);
    if (!asset) {
      return NextResponse.json(
        { ok: false, message: "Media asset not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { ok: true, asset },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, message: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { ok: false, message: "Failed to load media asset details." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdminAction();
    const { ipAddress } = await getRequestClientInfo();

    const rate = checkMediaRateLimit(
      `delete:${admin.adminId}:${ipAddress ?? "unknown"}`,
      30,
      60_000,
    );
    if (rate.limited) {
      return NextResponse.json(
        { ok: false, message: "Too many delete requests. Please wait a moment." },
        {
          status: 429,
          headers: { ...NO_STORE_HEADERS, "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    const { id } = await context.params;
    const assetId = parsePositiveInt(id);
    if (!assetId) {
      return NextResponse.json(
        { ok: false, message: "Invalid media asset ID." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    // Never trust a publicId or URL sent from the browser: always resolve from MySQL by verified ID.
    const asset = await getMediaAssetById(assetId);
    if (!asset) {
      return NextResponse.json(
        { ok: false, message: "Media asset not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    // getMediaAssetById already loads asset.references across all CMS tables.
    const references = asset.references;

    if (references.length > 0) {
      const refSummary = references
        .slice(0, 4)
        .map((r) => `${r.entityType}: ${r.label}`)
        .join(", ");
      return NextResponse.json(
        {
          ok: false,
          code: "MEDIA_IN_USE",
          references,
          message: `Cannot delete "${asset.originalFilename}" because it is referenced by ${references.length} CMS record(s) (${refSummary}). Replace or remove it from those records first.`,
        },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }

    if (
      !asset.folder.startsWith("canbroad/") &&
      !asset.cloudinaryPublicId.startsWith("canbroad/")
    ) {
      return NextResponse.json(
        { ok: false, message: "Cannot delete assets outside the canbroad/ folder." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const status = getCloudinaryConfigStatus();
    if (!status.configured) {
      return NextResponse.json(
        {
          ok: false,
          code: "CLOUDINARY_NOT_CONFIGURED",
          message: `Cannot delete from Cloudinary because credentials are missing (${status.missing.join(", ")}).`,
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const destroyRes = await destroyCloudinaryResource(asset.cloudinaryPublicId);
    if (!destroyRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: `Cloudinary rejected asset deletion (${destroyRes.result}). Database record was kept intact.`,
        },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    await deleteMediaAssetById(asset.id);
    invalidatePublicCaches([CACHE_TAGS.media], ["/admin/media"], "route");

    return NextResponse.json(
      {
        ok: true,
        message: `Deleted "${asset.originalFilename}" from Cloudinary and the Media Library.`,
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
      "[api/admin/media/[id]] DELETE error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, message: "Failed to delete media asset." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
