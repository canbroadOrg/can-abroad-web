import {
  detectImageFormatFromBytes,
  expectedFormatFromExtension,
  expectedFormatFromMime,
  formatBytes,
  isAllowedFilenameExtension,
  isAllowedMimeType,
  MAX_MEDIA_DIMENSION_PX,
  MAX_MEDIA_FILE_BYTES,
  type MediaCategory,
} from "@/lib/media-constants";

export interface UploadedMediaAsset {
  id: number;
  cloudinaryPublicId: string;
  secureUrl: string;
  originalFilename: string;
  resourceType: string;
  format: string;
  width: number | null;
  height: number | null;
  bytes: number;
  folder: string;
  category: MediaCategory;
  altText: string | null;
  createdAt: string;
}

export type DirectUploadPhase =
  | "idle"
  | "validating"
  | "authorizing"
  | "uploading"
  | "verifying"
  | "success"
  | "error";

export interface InspectedMediaFile {
  previewUrl: string;
  width: number;
  height: number;
  headerBase64: string;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function readImageDimensions(
  objectUrl: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      reject(new Error("Could not decode image dimensions. File may be corrupted."));
    };
    img.src = objectUrl;
  });
}

/**
 * Validates an image file on the client (extension, MIME, size, magic-byte header, and pixel dimensions).
 * Caller is responsible for revoking `previewUrl` when done.
 */
export async function validateAndInspectMediaFile(
  file: File,
): Promise<{ ok: true; data: InspectedMediaFile } | { ok: false; message: string }> {
  if (!isAllowedFilenameExtension(file.name)) {
    return {
      ok: false,
      message: `"${file.name}": Unsupported file format. Allowed formats: JPEG, PNG, WebP, AVIF.`,
    };
  }

  const mime = (file.type || "").trim().toLowerCase();
  if (!mime || !isAllowedMimeType(mime)) {
    return {
      ok: false,
      message: `"${file.name}": Unsupported MIME type (${mime || "unknown"}). Only JPEG, PNG, WebP, and AVIF are allowed.`,
    };
  }

  if (file.size <= 0 || file.size > MAX_MEDIA_FILE_BYTES) {
    return {
      ok: false,
      message: `"${file.name}" is ${formatBytes(file.size)}. Maximum allowed image size is ${formatBytes(MAX_MEDIA_FILE_BYTES)}.`,
    };
  }

  const sliceBuffer = await file.slice(0, 64).arrayBuffer();
  const headerBytes = new Uint8Array(sliceBuffer);
  const detected = detectImageFormatFromBytes(headerBytes);
  const extFmt = expectedFormatFromExtension(file.name);
  const mimeFmt = expectedFormatFromMime(mime);

  if (!detected || detected !== extFmt || detected !== mimeFmt) {
    return {
      ok: false,
      message: `"${file.name}": File content signature does not match ${extFmt?.toUpperCase() ?? "allowed image"}. Rejected for security.`,
    };
  }

  const previewUrl = URL.createObjectURL(file);
  try {
    const { width, height } = await readImageDimensions(previewUrl);
    if (width <= 0 || height <= 0) {
      URL.revokeObjectURL(previewUrl);
      return { ok: false, message: `"${file.name}": Image dimensions could not be verified.` };
    }
    if (width > MAX_MEDIA_DIMENSION_PX || height > MAX_MEDIA_DIMENSION_PX) {
      URL.revokeObjectURL(previewUrl);
      return {
        ok: false,
        message: `"${file.name}" is ${width}×${height} px. Maximum allowed dimensions are ${MAX_MEDIA_DIMENSION_PX}×${MAX_MEDIA_DIMENSION_PX} px.`,
      };
    }

    return {
      ok: true,
      data: {
        previewUrl,
        width,
        height,
        headerBase64: bytesToBase64(headerBytes),
      },
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    return {
      ok: false,
      message: err instanceof Error ? err.message : `"${file.name}": Invalid image file.`,
    };
  }
}

export async function uploadInspectedMediaFile(input: {
  file: File;
  category: MediaCategory;
  width: number | null;
  height: number | null;
  headerBase64: string;
  altText?: string | null;
  signal?: AbortSignal;
  onPhase?: (phase: "authorizing" | "uploading" | "verifying", progress: number) => void;
}): Promise<UploadedMediaAsset> {
  const { file, category, width, height, headerBase64, altText, signal, onPhase } = input;

  if (signal?.aborted) {
    throw new DOMException("Upload cancelled.", "AbortError");
  }

  onPhase?.("authorizing", 8);

  const signRes = await fetch("/api/admin/media/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      category,
      filename: file.name,
      mimeType: file.type,
      fileSize: file.size,
      width,
      height,
      headerBase64,
    }),
  });

  const signJson = (await signRes.json().catch(() => null)) as {
    ok?: boolean;
    message?: string;
    uploadParams?: {
      uploadUrl: string;
      apiKey: string;
      signature: string;
      timestamp: number;
      folder: string;
      publicId: string;
      allowedFormats: string;
      overwrite: string;
    };
  } | null;

  if (!signRes.ok || !signJson?.ok || !signJson.uploadParams) {
    throw new Error(signJson?.message || "Server rejected upload authorization.");
  }

  const params = signJson.uploadParams;
  onPhase?.("uploading", 15);

  const cloudinaryResponse = await new Promise<{
    public_id: string;
    version: number | string;
    signature: string;
    secure_url: string;
  }>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Upload cancelled.", "AbortError"));
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", params.uploadUrl, true);

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException("Upload cancelled.", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(90, Math.max(18, Math.round((ev.loaded / ev.total) * 75) + 15));
        onPhase?.("uploading", pct);
      }
    };

    xhr.onload = () => {
      signal?.removeEventListener("abort", onAbort);
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(xhr.responseText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && parsed && typeof parsed.public_id === "string") {
        resolve({
          public_id: parsed.public_id,
          version: (parsed.version as number | string) ?? "",
          signature: String(parsed.signature ?? ""),
          secure_url: String(parsed.secure_url ?? ""),
        });
      } else {
        const cloudErr =
          parsed &&
          typeof parsed.error === "object" &&
          parsed.error !== null &&
          "message" in parsed.error
            ? String((parsed.error as { message: unknown }).message)
            : `Cloudinary upload failed (HTTP ${xhr.status}).`;
        reject(new Error(cloudErr));
      }
    };

    xhr.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      reject(new Error("Network error while uploading image to Cloudinary."));
    };

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", params.apiKey);
    formData.append("timestamp", String(params.timestamp));
    formData.append("signature", params.signature);
    formData.append("folder", params.folder);
    formData.append("public_id", params.publicId);
    formData.append("allowed_formats", params.allowedFormats);
    formData.append("overwrite", params.overwrite);

    xhr.send(formData);
  });

  if (signal?.aborted) {
    throw new DOMException("Upload cancelled.", "AbortError");
  }

  onPhase?.("verifying", 95);

  const completeRes = await fetch("/api/admin/media/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      publicId: cloudinaryResponse.public_id,
      version: cloudinaryResponse.version,
      signature: cloudinaryResponse.signature,
      category,
      originalFilename: file.name,
      altText: altText ?? undefined,
    }),
  });

  const completeJson = (await completeRes.json().catch(() => null)) as {
    ok?: boolean;
    message?: string;
    asset?: UploadedMediaAsset;
  } | null;

  if (!completeRes.ok || !completeJson?.ok || !completeJson.asset) {
    throw new Error(completeJson?.message || "Server could not verify uploaded image.");
  }

  return completeJson.asset;
}
