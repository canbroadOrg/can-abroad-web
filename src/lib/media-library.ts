import "server-only";

import fs from "node:fs/promises";
import path from "node:path";

export interface MediaAssetItem {
  url: string;
  category: string;
  filename: string;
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
