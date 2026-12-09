export const CLOUDINARY_ROOT_FOLDER = "canbroad";

export const MEDIA_CATEGORIES = [
  "destinations",
  "services",
  "testimonials",
  "blogs",
  "universities",
  "events",
  "pages",
  "offices",
  "general",
] as const;

export type MediaCategory = (typeof MEDIA_CATEGORIES)[number];

export const MEDIA_CATEGORY_LABELS: Record<MediaCategory, string> = {
  destinations: "Destinations",
  services: "Services",
  testimonials: "Testimonials",
  blogs: "Blogs & Articles",
  universities: "Universities",
  events: "Events",
  pages: "Page Sections",
  offices: "Office Locations",
  general: "General",
};

export const MAX_MEDIA_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_MEDIA_DIMENSION_PX = 8000; // 8000 x 8000 px

export const ALLOWED_MEDIA_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const ALLOWED_MEDIA_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"] as const;

export const ALLOWED_CLOUDINARY_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"] as const;

export type AllowedImageFormat = "jpg" | "png" | "webp" | "avif";

const MIME_SET = new Set<string>(ALLOWED_MEDIA_MIME_TYPES);
const EXT_SET = new Set<string>(ALLOWED_MEDIA_EXTENSIONS);
const CATEGORY_SET = new Set<string>(MEDIA_CATEGORIES);
const CLOUDINARY_FORMAT_SET = new Set<string>(ALLOWED_CLOUDINARY_FORMATS);

export function isValidMediaCategory(value: unknown): value is MediaCategory {
  return typeof value === "string" && CATEGORY_SET.has(value);
}

export function getCloudinaryFolderForCategory(category: MediaCategory): string {
  return `${CLOUDINARY_ROOT_FOLDER}/${category}`;
}

export function extractCategoryFromFolder(folder: string | null | undefined): MediaCategory {
  if (!folder) return "general";
  const normalized = folder.replace(/^\/+|\/+$/g, "");
  const parts = normalized.split("/");
  const candidate = parts[0] === CLOUDINARY_ROOT_FOLDER && parts.length > 1 ? parts[1] : parts[0];
  return isValidMediaCategory(candidate) ? candidate : "general";
}

export function isAllowedMimeType(mime: string): boolean {
  return MIME_SET.has(mime.trim().toLowerCase());
}

export function isAllowedCloudinaryFormat(format: string | null | undefined): boolean {
  if (!format) return false;
  return CLOUDINARY_FORMAT_SET.has(format.trim().toLowerCase());
}

export function getFileExtension(filename: string): string {
  const clean = filename.trim().split(/[\\/]/).pop() ?? "";
  const idx = clean.lastIndexOf(".");
  if (idx <= 0) return "";
  return clean.slice(idx).toLowerCase();
}

export function isAllowedFilenameExtension(filename: string): boolean {
  return EXT_SET.has(getFileExtension(filename));
}

export function expectedFormatFromExtension(filename: string): AllowedImageFormat | null {
  const ext = getFileExtension(filename);
  if (ext === ".jpg" || ext === ".jpeg") return "jpg";
  if (ext === ".png") return "png";
  if (ext === ".webp") return "webp";
  if (ext === ".avif") return "avif";
  return null;
}

export function expectedFormatFromMime(mime: string): AllowedImageFormat | null {
  const lower = mime.trim().toLowerCase();
  if (lower === "image/jpeg") return "jpg";
  if (lower === "image/png") return "png";
  if (lower === "image/webp") return "webp";
  if (lower === "image/avif") return "avif";
  return null;
}

/**
 * Produces a safe, URL-friendly filename stem (without extension) for Cloudinary public_id generation.
 */
export function sanitizeMediaStem(filename: string): string {
  const base = filename.trim().split(/[\\/]/).pop() ?? "image";
  const dotIdx = base.lastIndexOf(".");
  const rawStem = dotIdx > 0 ? base.slice(0, dotIdx) : base;
  const cleaned = rawStem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return cleaned || "image";
}

export function sanitizeDisplayFilename(filename: string): string {
  const base = filename.trim().split(/[\\/]/).pop() ?? "image";
  const cleaned = base.replace(/[\u0000-\u001f<>:"/\\|?*]+/g, "_").trim();
  return cleaned.slice(0, 200) || "image";
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  if (start + length > bytes.length) return "";
  let out = "";
  for (let i = start; i < start + length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

/**
 * Inspects file header magic bytes so spoofed MIME types or SVG/HTML payloads are rejected
 * on both client and server.
 */
export function detectImageFormatFromBytes(bytes: Uint8Array): AllowedImageFormat | null {
  if (bytes.length < 12) return null;

  // Reject XML/SVG/HTML text prefixes defensively
  const headText = readAscii(bytes, 0, Math.min(bytes.length, 32)).trimStart().toLowerCase();
  if (headText.startsWith("<svg") || headText.startsWith("<?xml") || headText.startsWith("<!doctype") || headText.startsWith("<html")) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // WebP: RIFF....WEBP
  if (readAscii(bytes, 0, 4) === "RIFF" && readAscii(bytes, 8, 4) === "WEBP") {
    return "webp";
  }

  // AVIF: ISO BMFF box 'ftyp' with avif/avis brand
  if (readAscii(bytes, 4, 4) === "ftyp") {
    const majorBrand = readAscii(bytes, 8, 4);
    if (majorBrand === "avif" || majorBrand === "avis") {
      return "avif";
    }
    if (majorBrand === "mif1" || majorBrand === "msf1") {
      const limit = Math.min(bytes.length, 64);
      for (let offset = 16; offset + 4 <= limit; offset += 4) {
        const brand = readAscii(bytes, offset, 4);
        if (brand === "avif" || brand === "avis") {
          return "avif";
        }
      }
    }
  }

  return null;
}
