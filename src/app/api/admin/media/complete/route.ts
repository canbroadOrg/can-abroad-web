import { NextResponse, type NextRequest } from "next/server";
import { AdminAuthError, getRequestClientInfo, requireAdminAction } from "@/lib/auth";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  destroyCloudinaryResource,
  fetchCloudinaryResource,
  getCloudinaryConfigStatus,
  verifyCloudinaryUploadResponseSignature,
} from "@/lib/cloudinary";
import {
  CLOUDINARY_ROOT_FOLDER,
  isAllowedCloudinaryFormat,
  isValidMediaCategory,
  MAX_MEDIA_DIMENSION_PX,
  MAX_MEDIA_FILE_BYTES,
  sanitizeDisplayFilename,
} from "@/lib/media-constants";
import { checkMediaRateLimit } from "@/lib/media-rate-limit";
import { upsertMediaAsset } from "@/lib/queries/media";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };
const PUBLIC_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9/_-]{1,250}$/;

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminAction();
    const { ipAddress } = await getRequestClientInfo();

    const rate = checkMediaRateLimit(
      `complete:${admin.adminId}:${ipAddress ?? "unknown"}`,
      60,
      60_000,
    );
    if (rate.limited) {
      return NextResponse.json(
        { ok: false, message: "Too many upload completion requests. Please wait a moment." },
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
          message: `Cloudinary is not configured (${status.missing.join(", ")}).`,
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const body = (await request.json().catch(() => null)) as {
      publicId?: unknown;
      version?: unknown;
      signature?: unknown;
      category?: unknown;
      originalFilename?: unknown;
      altText?: unknown;
    } | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, message: "Invalid upload completion payload." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const publicId = typeof body.publicId === "string" ? body.publicId.trim() : "";
    const signature = typeof body.signature === "string" ? body.signature.trim() : "";
    const version =
      typeof body.version === "number" || typeof body.version === "string"
        ? String(body.version).trim()
        : "";

    if (!publicId || publicId.includes("..") || !PUBLIC_ID_RE.test(publicId)) {
      return NextResponse.json(
        { ok: false, message: "Invalid Cloudinary public_id." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    if (!version || !signature || !verifyCloudinaryUploadResponseSignature(publicId, version, signature)) {
      return NextResponse.json(
        { ok: false, message: "Cloudinary upload signature verification failed." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    if (!isValidMediaCategory(body.category)) {
      return NextResponse.json(
        { ok: false, message: "Invalid media category." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const resource = await fetchCloudinaryResource(publicId).catch(() => null);
    if (!resource) {
      return NextResponse.json(
        { ok: false, message: "Uploaded asset could not be verified on Cloudinary." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    const expectedFolderPrefix = `${CLOUDINARY_ROOT_FOLDER}/`;
    const inAllowedFolder =
      resource.folder.startsWith(expectedFolderPrefix) ||
      resource.publicId.startsWith(expectedFolderPrefix);

    const invalidReason = !inAllowedFolder
      ? "Asset is outside allowed application folder."
      : resource.resourceType !== "image"
        ? "Uploaded asset must be an image."
        : !isAllowedCloudinaryFormat(resource.format)
          ? `Unsupported Cloudinary format "${resource.format}".`
          : resource.bytes <= 0 || resource.bytes > MAX_MEDIA_FILE_BYTES
            ? "Uploaded asset exceeds the 10 MB size limit."
            : resource.width !== null &&
                resource.height !== null &&
                (resource.width > MAX_MEDIA_DIMENSION_PX ||
                  resource.height > MAX_MEDIA_DIMENSION_PX)
              ? `Image dimensions exceed the ${MAX_MEDIA_DIMENSION_PX}x${MAX_MEDIA_DIMENSION_PX} limit.`
              : !resource.secureUrl.startsWith("https://res.cloudinary.com/")
                ? "Unexpected Cloudinary delivery URL."
                : null;

    if (invalidReason) {
      await destroyCloudinaryResource(resource.publicId).catch(() => null);
      return NextResponse.json(
        { ok: false, message: invalidReason },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const originalFilename =
      typeof body.originalFilename === "string" && body.originalFilename.trim()
        ? sanitizeDisplayFilename(body.originalFilename)
        : resource.originalFilename;
    const altText =
      typeof body.altText === "string" ? body.altText.trim().slice(0, 255) || null : null;

    const asset = await upsertMediaAsset({
      cloudinaryPublicId: resource.publicId,
      secureUrl: resource.secureUrl,
      originalFilename,
      resourceType: resource.resourceType,
      format: resource.format,
      width: resource.width,
      height: resource.height,
      bytes: resource.bytes,
      folder: resource.folder,
      category: body.category,
      altText,
      uploadedByAdminId: admin.adminId,
    });

    try {
      invalidatePublicCaches([CACHE_TAGS.media], ["/admin/media"], "route");
    } catch (cacheErr) {
      console.warn(
        "[api/admin/media/complete] Cache invalidation warning:",
        cacheErr instanceof Error ? cacheErr.message : String(cacheErr),
      );
    }

    return NextResponse.json(
      { ok: true, asset },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, message: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      );
    }
    const detail = err instanceof Error ? err.message : String(err);
    console.error("[api/admin/media/complete] Error recording uploaded asset:", detail);
    return NextResponse.json(
      {
        ok: false,
        message: detail
          ? `Failed to verify and save uploaded media record: ${detail}`
          : "Failed to verify and save uploaded media record.",
      },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
