import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import nextEnv from "@next/env";
import { v2 as cloudinary } from "cloudinary";

const { loadEnvConfig } = nextEnv;

const MANIFEST_PATH = path.resolve(process.cwd(), "database", "seeds", "cloudinary-manifest.json");
const IMAGES_ROOT = path.resolve(process.cwd(), "public", "images");

const SUBFOLDER_TO_CATEGORY = {
  blogs: "blogs",
  branding: "general",
  destinations: "destinations",
  hero: "pages",
  offices: "offices",
  services: "services",
  testimonials: "testimonials",
  universities: "universities",
};

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function sanitizeStem(filename) {
  const base = path.basename(filename, path.extname(filename));
  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "image"
  );
}

async function walkImages(dirPath, rootDir, list = []) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      await walkImages(full, rootDir, list);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      const rel = path.relative(rootDir, full).replace(/\\/g, "/");
      const topFolder = rel.includes("/") ? rel.split("/")[0] : "general";
      const category = SUBFOLDER_TO_CATEGORY[topFolder] ?? "general";
      list.push({
        fullPath: full,
        relPath: rel,
        localUrl: `/images/${rel}`,
        filename: entry.name,
        stem: sanitizeStem(entry.name),
        category,
        cloudinaryFolder: `canbroad/${category}`,
      });
    }
  }
  return list;
}

async function sha256File(filePath) {
  const buf = await fs.readFile(filePath);
  return {
    hash: crypto.createHash("sha256").update(buf).digest("hex"),
    bytes: buf.length,
  };
}

async function readManifest() {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.assets && typeof parsed.assets === "object") {
      return parsed;
    }
  } catch {
    // Manifest does not exist yet
  }
  return { version: 1, updatedAt: null, assets: {} };
}

async function tryFetchExistingResource(candidateIds) {
  for (const id of candidateIds) {
    if (!id) continue;
    try {
      const res = await cloudinary.api.resource(id, { resource_type: "image" });
      if (res && res.public_id && res.secure_url) {
        return res;
      }
    } catch (err) {
      const status = err?.error?.http_code ?? err?.http_code;
      if (status !== 404) {
        throw err;
      }
    }
  }
  return null;
}

async function verifyUrlAccessible(url) {
  const res = await fetch(url, { method: "HEAD" });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const ct = res.headers.get("content-type") || "";
  if (!ct.startsWith("image/")) {
    throw new Error(`Unexpected content-type "${ct}" for ${url}`);
  }
}

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME ?? "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY ?? "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET ?? "").trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Missing Cloudinary credentials. Ensure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are set.",
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  const verifyOnly = process.argv.includes("--verify-only");
  const files = (await walkImages(IMAGES_ROOT, IMAGES_ROOT)).sort((a, b) =>
    a.localUrl.localeCompare(b.localUrl),
  );
  const manifest = await readManifest();

  const summary = {
    discovered: files.length,
    uploaded: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    verified: 0,
    failures: [],
  };

  console.log(`Discovered ${files.length} local image assets under public/images/`);

  for (const item of files) {
    try {
      const { hash, bytes } = await sha256File(item.fullPath);
      const existingEntry = manifest.assets[item.localUrl];
      const deterministicFullId = `${item.cloudinaryFolder}/${item.stem}`;

      if (verifyOnly) {
        if (!existingEntry?.secureUrl) {
          throw new Error("Missing from manifest");
        }
        await verifyUrlAccessible(existingEntry.secureUrl);
        summary.verified += 1;
        console.log(`  [VERIFIED] ${item.localUrl} -> ${existingEntry.publicId}`);
        continue;
      }

      // Check if already in manifest with matching hash & still present on Cloudinary
      if (existingEntry && existingEntry.sha256 === hash && existingEntry.publicId) {
        const remote = await tryFetchExistingResource([existingEntry.publicId]);
        if (remote) {
          await verifyUrlAccessible(remote.secure_url);
          manifest.assets[item.localUrl] = {
            localUrl: item.localUrl,
            publicId: remote.public_id,
            secureUrl: remote.secure_url,
            resourceType: remote.resource_type || "image",
            format: remote.format,
            width: remote.width ?? null,
            height: remote.height ?? null,
            bytes: remote.bytes ?? bytes,
            folder: remote.asset_folder || remote.folder || item.cloudinaryFolder,
            category: item.category,
            originalFilename: item.filename,
            sha256: hash,
          };
          summary.skipped += 1;
          summary.verified += 1;
          console.log(`  [SKIP]     ${item.localUrl} (already synced: ${remote.public_id})`);
          continue;
        }
      }

      // Check if deterministic public ID already exists on Cloudinary
      const existingRemote = await tryFetchExistingResource([
        existingEntry?.publicId,
        deterministicFullId,
      ]);

      const shouldOverwrite = Boolean(existingRemote && existingEntry && existingEntry.sha256 !== hash);

      if (existingRemote && !existingEntry) {
        // Exists on Cloudinary already (e.g., manifest was deleted or first run after prior upload)
        await verifyUrlAccessible(existingRemote.secure_url);
        manifest.assets[item.localUrl] = {
          localUrl: item.localUrl,
          publicId: existingRemote.public_id,
          secureUrl: existingRemote.secure_url,
          resourceType: existingRemote.resource_type || "image",
          format: existingRemote.format,
          width: existingRemote.width ?? null,
          height: existingRemote.height ?? null,
          bytes: existingRemote.bytes ?? bytes,
          folder: existingRemote.asset_folder || existingRemote.folder || item.cloudinaryFolder,
          category: item.category,
          originalFilename: item.filename,
          sha256: hash,
        };
        summary.skipped += 1;
        summary.verified += 1;
        console.log(`  [SKIP]     ${item.localUrl} (found on Cloudinary: ${existingRemote.public_id})`);
        continue;
      }

      const uploadRes = await cloudinary.uploader.upload(item.fullPath, {
        folder: item.cloudinaryFolder,
        asset_folder: item.cloudinaryFolder,
        public_id: item.stem,
        use_filename: false,
        unique_filename: false,
        overwrite: shouldOverwrite,
        invalidate: shouldOverwrite,
        resource_type: "image",
      });

      await verifyUrlAccessible(uploadRes.secure_url);

      manifest.assets[item.localUrl] = {
        localUrl: item.localUrl,
        publicId: uploadRes.public_id,
        secureUrl: uploadRes.secure_url,
        resourceType: uploadRes.resource_type || "image",
        format: uploadRes.format,
        width: uploadRes.width ?? null,
        height: uploadRes.height ?? null,
        bytes: uploadRes.bytes ?? bytes,
        folder: uploadRes.asset_folder || uploadRes.folder || item.cloudinaryFolder,
        category: item.category,
        originalFilename: item.filename,
        sha256: hash,
      };

      if (shouldOverwrite) {
        summary.updated += 1;
        console.log(`  [UPDATED]  ${item.localUrl} -> ${uploadRes.public_id}`);
      } else {
        summary.uploaded += 1;
        console.log(`  [UPLOADED] ${item.localUrl} -> ${uploadRes.public_id}`);
      }
      summary.verified += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      summary.failed += 1;
      summary.failures.push({ localUrl: item.localUrl, error: msg });
      console.error(`  [FAILED]   ${item.localUrl}: ${msg}`);
    }
  }

  if (!verifyOnly) {
    manifest.updatedAt = new Date().toISOString();
    await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });
    await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    console.log(`\nManifest written to ${path.relative(process.cwd(), MANIFEST_PATH)}`);
  }

  console.log("\nCloudinary Migration Summary:");
  console.log(`  Discovered: ${summary.discovered}`);
  console.log(`  Uploaded:   ${summary.uploaded}`);
  console.log(`  Updated:    ${summary.updated}`);
  console.log(`  Skipped:    ${summary.skipped}`);
  console.log(`  Verified:   ${summary.verified}`);
  console.log(`  Failed:     ${summary.failed}`);

  if (summary.failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Media migration failed:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
