import { NextResponse, type NextRequest } from "next/server";
import { AdminAuthError, getRequestClientInfo, requireAdminAction } from "@/lib/auth";
import { createSignedUploadParams, getCloudinaryConfigStatus } from "@/lib/cloudinary";
import {
  detectImageFormatFromBytes,
  expectedFormatFromExtension,
  expectedFormatFromMime,
  isAllowedFilenameExtension,
  isAllowedMimeType,
  isValidMediaCategory,
  MAX_MEDIA_DIMENSION_PX,
  MAX_MEDIA_FILE_BYTES,
} from "@/lib/media-constants";
import { checkMediaRateLimit } from "@/lib/media-rate-limit";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminAction();
    const { ipAddress } = await getRequestClientInfo();

    const rate = checkMediaRateLimit(`sign:${admin.adminId}:${ipAddress ?? "unknown"}`, 30, 60_000);
    if (rate.limited) {
      return NextResponse.json(
        {
          ok: false,
          message: "Too many upload signature requests. Please wait a moment and try again.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(rate.retryAfterSeconds),
          },
        },
      );
    }

    const body = (await request.json().catch(() => null)) as {
      category?: unknown;
      filename?: unknown;
      mimeType?: unknown;
      fileSize?: unknown;
      width?: unknown;
      height?: unknown;
      headerBase64?: unknown;
    } | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, message: "Invalid upload authorization request payload." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    if (!isValidMediaCategory(body.category)) {
      return NextResponse.json(
        { ok: false, message: "Invalid media folder category." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const filename = typeof body.filename === "string" ? body.filename.trim() : "";
    if (!filename || filename.length > 255 || !isAllowedFilenameExtension(filename)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Unsupported file format. Only JPEG, PNG, WebP, and AVIF images are allowed.",
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const mimeType = typeof body.mimeType === "string" ? body.mimeType.trim().toLowerCase() : "";
    if (!mimeType || !isAllowedMimeType(mimeType)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Unsupported image MIME type. Only JPEG, PNG, WebP, and AVIF are allowed.",
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const fileSize = Number(body.fileSize);
    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_MEDIA_FILE_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          message: "Image size must be greater than 0 bytes and at most 10 MB.",
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    if (body.width !== undefined && body.width !== null) {
      const width = Number(body.width);
      if (!Number.isFinite(width) || width <= 0 || width > MAX_MEDIA_DIMENSION_PX) {
        return NextResponse.json(
          {
            ok: false,
            message: `Image width must be between 1 and ${MAX_MEDIA_DIMENSION_PX} pixels.`,
          },
          { status: 400, headers: NO_STORE_HEADERS },
        );
      }
    }

    if (body.height !== undefined && body.height !== null) {
      const height = Number(body.height);
      if (!Number.isFinite(height) || height <= 0 || height > MAX_MEDIA_DIMENSION_PX) {
        return NextResponse.json(
          {
            ok: false,
            message: `Image height must be between 1 and ${MAX_MEDIA_DIMENSION_PX} pixels.`,
          },
          { status: 400, headers: NO_STORE_HEADERS },
        );
      }
    }

    const headerBase64 = typeof body.headerBase64 === "string" ? body.headerBase64.trim() : "";
    if (!headerBase64 || headerBase64.length > 256) {
      return NextResponse.json(
        { ok: false, message: "Missing file header signature for server format verification." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const headerBytes = Uint8Array.from(Buffer.from(headerBase64, "base64"));
    const detectedFormat = detectImageFormatFromBytes(headerBytes);
    const extFormat = expectedFormatFromExtension(filename);
    const mimeFormat = expectedFormatFromMime(mimeType);

    if (!detectedFormat || detectedFormat !== extFormat || detectedFormat !== mimeFormat) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "File contents do not match an allowed image format (JPEG, PNG, WebP, or AVIF). SVG and unsupported files are rejected.",
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const status = getCloudinaryConfigStatus();
    if (!status.configured) {
      return NextResponse.json(
        {
          ok: false,
          code: "CLOUDINARY_NOT_CONFIGURED",
          missing: status.missing,
          message: `Cloudinary is not configured. Missing server environment variables: ${status.missing.join(", ")}.`,
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const uploadParams = createSignedUploadParams({
      category: body.category,
      filename,
    });

    return NextResponse.json(
      { ok: true, uploadParams },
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
      "[api/admin/media/sign] Error signing upload:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, message: "Failed to authorize image upload." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
