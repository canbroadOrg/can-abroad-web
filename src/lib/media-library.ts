import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { listMediaAssetsForAdmin } from "@/lib/queries/media";

export interface MediaAssetItem {
  url: string;
  category: string;
  filename: string;
  source?: "local" | "cloudinary";
  id?: number;
  publicId?: string | null;
  format?: string | null;
  width?: number | null;
  height?: number | null;
  bytes?: number | null;
  folder?: string | null;
  createdAt?: string | null;
  usageCount?: number;
}

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".svg", ".avif"]);

async function walkImagesDir(dirPath: string, rootDir: string, items: MediaAssetItem[]) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      await walkImagesDir(full, rootDir, items);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!IMAGE_EXTENSIONS.has(ext)) continue;
      const rel = path.relative(rootDir, full).replace(/\\/g, "/");
      const parts = rel.split("/");
      const category = parts.length > 1 ? parts[0] : "general";
      items.push({
        url: `/images/${rel}`,
        category,
        filename: entry.name,
        source: "local",
      });
    }
  }
}

/**
 * Lists local image assets present under public/images for the CMS Media Selector.
 */
export async function listLocalMediaAssets(): Promise<MediaAssetItem[]> {
  const imagesRoot = path.resolve(process.cwd(), "public", "images");
  const items: MediaAssetItem[] = [];
  await walkImagesDir(imagesRoot, imagesRoot, items);
  return items.sort((a, b) => a.url.localeCompare(b.url));
}

/**
 * Lists both Cloudinary-uploaded assets (from MySQL `media_assets`) and local `public/images` assets
 * for the CMS MediaPicker across all admin editors.
 */
export async function listCombinedMediaAssets(): Promise<MediaAssetItem[]> {
  const [localAssets, cloudinaryResult] = await Promise.all([
    listLocalMediaAssets(),
    listMediaAssetsForAdmin({ sort: "newest", page: 1, pageSize: 100 }).catch(() => ({
      items: [],
      total: 0,
      page: 1,
      pageSize: 100,
      totalPages: 1,
    })),
  ]);

  const cloudinaryItems: MediaAssetItem[] = cloudinaryResult.items.map((item) => ({
    url: item.secureUrl,
    category: item.category,
    filename: item.originalFilename,
    source: "cloudinary",
    id: item.id,
    publicId: item.cloudinaryPublicId,
    format: item.format,
    width: item.width,
    height: item.height,
    bytes: item.bytes,
    folder: item.folder,
    createdAt: item.createdAt,
    usageCount: item.usageCount,
  }));

  return [...cloudinaryItems, ...localAssets];
}
