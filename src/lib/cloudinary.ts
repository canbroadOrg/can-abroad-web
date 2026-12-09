import "server-only";

import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import {
  CLOUDINARY_ROOT_FOLDER,
  extractCategoryFromFolder,
  getCloudinaryFolderForCategory,
  isAllowedCloudinaryFormat,
  MEDIA_CATEGORIES,
  sanitizeMediaStem,
  type MediaCategory,
} from "@/lib/media-constants";

export interface CloudinaryConfigStatus {
  configured: boolean;
  cloudName: string | null;
  missing: ("CLOUDINARY_CLOUD_NAME" | "CLOUDINARY_API_KEY" | "CLOUDINARY_API_SECRET")[];
}

export interface SignedUploadParams {
  uploadUrl: string;
  cloudName: string;
  apiKey: string;
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  allowedFormats: string;
  overwrite: "false";
}

export interface CloudinaryResourceMetadata {
  publicId: string;
  secureUrl: string;
  originalFilename: string;
  resourceType: string;
  format: string;
  width: number | null;
  height: number | null;
  bytes: number;
  folder: string;
  category: MediaCategory;
  createdAt: string | null;
}

function readCloudinaryCredentials() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME ?? "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY ?? "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET ?? "").trim();
  return { cloudName, apiKey, apiSecret };
}

export function getCloudinaryConfigStatus(): CloudinaryConfigStatus {
  const { cloudName, apiKey, apiSecret } = readCloudinaryCredentials();
  const missing: CloudinaryConfigStatus["missing"] = [];
  if (!cloudName) missing.push("CLOUDINARY_CLOUD_NAME");
  if (!apiKey) missing.push("CLOUDINARY_API_KEY");
  if (!apiSecret) missing.push("CLOUDINARY_API_SECRET");
  return {
    configured: missing.length === 0,
    cloudName: cloudName || null,
    missing,
  };
}

function getConfiguredClient() {
  const status = getCloudinaryConfigStatus();
  if (!status.configured) {
    throw new Error(
      `Cloudinary is not configured. Missing environment variables: ${status.missing.join(", ")}.`,
    );
  }
  const { cloudName, apiKey, apiSecret } = readCloudinaryCredentials();
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  return { client: cloudinary, cloudName, apiKey, apiSecret };
}

/**
 * Generates short-lived signed upload parameters for a direct authenticated upload to Cloudinary.
 * Never exposes CLOUDINARY_API_SECRET and restricts uploads to fixed application folders.
 */
export function createSignedUploadParams(input: {
  category: MediaCategory;
  filename: string;
}): SignedUploadParams {
  const { client, cloudName, apiKey, apiSecret } = getConfiguredClient();

  const folder = getCloudinaryFolderForCategory(input.category);
  const stem = sanitizeMediaStem(input.filename);
  const suffix = crypto.randomBytes(4).toString("hex");
  const publicId = `${stem}-${suffix}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = "jpg,jpeg,png,webp,avif";
  const overwrite = "false" as const;

  const paramsToSign = {
    allowed_formats: allowedFormats,
    folder,
    overwrite,
    public_id: publicId,
    timestamp,
  };

  const signature = client.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    cloudName,
    apiKey,
    signature,
    timestamp,
    folder,
    publicId,
    allowedFormats,
    overwrite,
  };
}

/**
 * Verifies Cloudinary's upload response signature (`public_id` + `version`) using constant-time HMAC/hash comparison.
 */
export function verifyCloudinaryUploadResponseSignature(
  publicId: string,
  version: string | number,
  signature: string,
): boolean {
  const status = getCloudinaryConfigStatus();
  if (!status.configured || !signature) return false;
  const { apiSecret } = readCloudinaryCredentials();
  const payload = `public_id=${publicId}&version=${String(version)}${apiSecret}`;
  const expected = crypto.createHash("sha1").update(payload, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

interface RawCloudinaryResource {
  public_id?: string;
  secure_url?: string;
  original_filename?: string;
  resource_type?: string;
  format?: string;
  width?: number;
  height?: number;
  bytes?: number;
  folder?: string;
  asset_folder?: string;
  created_at?: string;
}

function normalizeResource(raw: RawCloudinaryResource): CloudinaryResourceMetadata | null {
  const publicId = typeof raw.public_id === "string" ? raw.public_id.trim() : "";
  const secureUrl = typeof raw.secure_url === "string" ? raw.secure_url.trim() : "";
  if (!publicId || !secureUrl) return null;

  const derivedFolderFromId = publicId.includes("/")
    ? publicId.slice(0, publicId.lastIndexOf("/"))
    : "";
  const folder =
    (typeof raw.asset_folder === "string" && raw.asset_folder.trim()) ||
    (typeof raw.folder === "string" && raw.folder.trim()) ||
    derivedFolderFromId ||
    `${CLOUDINARY_ROOT_FOLDER}/general`;

  const format = typeof raw.format === "string" ? raw.format.trim().toLowerCase() : "";
  const fallbackName = publicId.split("/").pop() || "image";
  const originalFilename =
    typeof raw.original_filename === "string" && raw.original_filename.trim()
      ? format && !raw.original_filename.toLowerCase().endsWith(`.${format}`)
        ? `${raw.original_filename.trim()}.${format}`
        : raw.original_filename.trim()
      : format
        ? `${fallbackName}.${format}`
        : fallbackName;

  return {
    publicId,
    secureUrl,
    originalFilename,
    resourceType: typeof raw.resource_type === "string" ? raw.resource_type : "image",
    format,
    width: typeof raw.width === "number" && Number.isFinite(raw.width) ? raw.width : null,
    height: typeof raw.height === "number" && Number.isFinite(raw.height) ? raw.height : null,
    bytes: typeof raw.bytes === "number" && Number.isFinite(raw.bytes) ? raw.bytes : 0,
    folder,
    category: extractCategoryFromFolder(folder),
    createdAt: typeof raw.created_at === "string" ? raw.created_at : null,
  };
}

/**
 * Fetches authoritative asset metadata directly from Cloudinary Admin API.
 */
export async function fetchCloudinaryResource(
  publicId: string,
): Promise<CloudinaryResourceMetadata | null> {
  const { client } = getConfiguredClient();
  const raw = (await client.api.resource(publicId, {
    resource_type: "image",
  })) as RawCloudinaryResource;
  return normalizeResource(raw);
}

/**
 * Lists uploaded Cloudinary image resources under the `canbroad/` namespace,
 * supporting both Fixed Folder Mode (prefix `canbroad/`) and Dynamic Folder Mode (`asset_folder`).
 */
export async function listCloudinaryResourcesInCanbroad(
  maxTotal = 500,
): Promise<CloudinaryResourceMetadata[]> {
  const { client } = getConfiguredClient();
  const byPublicId = new Map<string, CloudinaryResourceMetadata>();

  // 1. Query Fixed Folder Mode prefix `canbroad/`
  let nextCursor: string | undefined;
  let pages = 0;
  do {
    const res = (await client.api.resources({
      type: "upload",
      resource_type: "image",
      prefix: `${CLOUDINARY_ROOT_FOLDER}/`,
      max_results: 100,
      ...(nextCursor ? { next_cursor: nextCursor } : {}),
    })) as { resources?: RawCloudinaryResource[]; next_cursor?: string };

    for (const raw of res.resources ?? []) {
      const normalized = normalizeResource(raw);
      if (normalized && isAllowedCloudinaryFormat(normalized.format)) {
        byPublicId.set(normalized.publicId, normalized);
      }
    }
    nextCursor = res.next_cursor;
    pages += 1;
  } while (nextCursor && pages < 5 && byPublicId.size < maxTotal);

  // 2. Also query Dynamic Folder Mode folders (`canbroad/<category>`)
  for (const cat of MEDIA_CATEGORIES) {
    if (byPublicId.size >= maxTotal) break;
    const folderPath = getCloudinaryFolderForCategory(cat);
    try {
      const res = (await client.api.resources_by_asset_folder(folderPath, {
        max_results: 100,
      })) as { resources?: RawCloudinaryResource[] };

      for (const raw of res.resources ?? []) {
        const normalized = normalizeResource(raw);
        if (
          normalized &&
          normalized.resourceType === "image" &&
          isAllowedCloudinaryFormat(normalized.format)
        ) {
          byPublicId.set(normalized.publicId, normalized);
        }
      }
    } catch (err) {
      // Cloudinary returns 404 when an asset folder has no uploads yet; ignore cleanly.
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes("not found") && !msg.includes("404")) {
        console.warn(`[cloudinary] Failed to list asset_folder "${folderPath}":`, msg);
      }
    }
  }

  return Array.from(byPublicId.values());
}

/**
 * Deletes an uploaded image asset from Cloudinary.
 */
export async function destroyCloudinaryResource(
  publicId: string,
): Promise<{ ok: boolean; result: string }> {
  const { client } = getConfiguredClient();
  const res = (await client.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  })) as { result?: string };
  const result = typeof res?.result === "string" ? res.result : "unknown";
  return {
    ok: result === "ok" || result === "not found",
    result,
  };
}
