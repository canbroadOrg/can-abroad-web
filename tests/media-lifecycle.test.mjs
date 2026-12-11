import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { runSafeMediaCleanup } from "../src/lib/media-cleanup-core.ts";
import {
  detectImageFormatFromBytes,
  isAllowedFilenameExtension,
  isAllowedMimeType,
  MAX_MEDIA_FILE_BYTES,
} from "../src/lib/media-constants.ts";

function createDeps(overrides = {}) {
  const calls = {
    destroyed: [],
    deletedRows: [],
  };
  const deps = {
    resolvePublicId: async () => null,
    getAssetSecureUrl: async (pid) => `https://res.cloudinary.com/demo/image/upload/${pid}.png`,
    findReferences: async () => [],
    isCloudinaryConfigured: () => true,
    destroyCloudinary: async (pid) => {
      calls.destroyed.push(pid);
      return { ok: true, result: "ok" };
    },
    deleteMediaRow: async (pid) => {
      calls.deletedRows.push(pid);
    },
    ...overrides,
  };
  return { deps, calls };
}

describe("Safe Cloudinary Replacement & Deletion Lifecycle", () => {
  it("skips when no old URL or public ID is provided", async () => {
    const { deps, calls } = createDeps();
    const res = await runSafeMediaCleanup(
      { oldUrl: null, oldPublicId: null, newUrl: "https://res.cloudinary.com/x/new.png", contextLabel: "test#1" },
      deps,
    );
    assert.equal(res.status, "skipped_none");
    assert.equal(calls.destroyed.length, 0);
  });

  it("skips when old and new image URLs are identical", async () => {
    const { deps, calls } = createDeps();
    const url = "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/a.png";
    const res = await runSafeMediaCleanup(
      { oldUrl: url, oldPublicId: "canbroad/testimonials/a", newUrl: url, newPublicId: "canbroad/testimonials/a", contextLabel: "test#2" },
      deps,
    );
    assert.equal(res.status, "skipped_unchanged");
    assert.equal(calls.destroyed.length, 0);
  });

  it("never deletes assets outside the canbroad/ folder", async () => {
    const { deps, calls } = createDeps();
    const res = await runSafeMediaCleanup(
      {
        oldUrl: "https://res.cloudinary.com/demo/image/upload/other-app/photo.png",
        oldPublicId: "other-app/photo",
        newUrl: "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/new.png",
        newPublicId: "canbroad/testimonials/new",
        contextLabel: "test#3",
      },
      deps,
    );
    assert.equal(res.status, "skipped_unowned");
    assert.equal(calls.destroyed.length, 0);
  });

  it("skips deletion when another CMS record still references the old asset", async () => {
    const { deps, calls } = createDeps({
      findReferences: async () => [
        { entityType: "Testimonial", entityId: 6, label: "Sharon Das", editHref: "/admin/testimonials" },
      ],
    });
    const res = await runSafeMediaCleanup(
      {
        oldUrl: "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/sharon-das.png",
        oldPublicId: "canbroad/testimonials/sharon-das",
        newUrl: "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/new-student.png",
        newPublicId: "canbroad/testimonials/new-student",
        contextLabel: "accepted_students#1",
      },
      deps,
    );
    assert.equal(res.status, "skipped_in_use");
    assert.equal(res.referenceCount, 1);
    assert.equal(calls.destroyed.length, 0);
    assert.equal(calls.deletedRows.length, 0);
  });

  it("deletes old Cloudinary asset and media_assets row only when unreferenced", async () => {
    const { deps, calls } = createDeps();
    const res = await runSafeMediaCleanup(
      {
        oldUrl: "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/old.png",
        oldPublicId: "canbroad/testimonials/old",
        newUrl: "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/new.png",
        newPublicId: "canbroad/testimonials/new",
        contextLabel: "accepted_students#1",
      },
      deps,
    );
    assert.equal(res.status, "deleted");
    assert.deepEqual(calls.destroyed, ["canbroad/testimonials/old"]);
    assert.deepEqual(calls.deletedRows, ["canbroad/testimonials/old"]);
  });

  it("handles Cloudinary deletion failure without throwing or deleting DB media row", async () => {
    const { deps, calls } = createDeps({
      destroyCloudinary: async () => ({ ok: false, result: "error" }),
    });
    const res = await runSafeMediaCleanup(
      {
        oldUrl: "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/old.png",
        oldPublicId: "canbroad/testimonials/old",
        newUrl: "https://res.cloudinary.com/demo/image/upload/canbroad/testimonials/new.png",
        newPublicId: "canbroad/testimonials/new",
        contextLabel: "accepted_students#1",
      },
      deps,
    );
    assert.equal(res.status, "failed");
    assert.equal(calls.deletedRows.length, 0);
  });
});

describe("Media Validation Constants", () => {
  it("rejects unsupported extensions and MIME types such as SVG", () => {
    assert.equal(isAllowedFilenameExtension("avatar.svg"), false);
    assert.equal(isAllowedFilenameExtension("avatar.png"), true);
    assert.equal(isAllowedMimeType("image/svg+xml"), false);
    assert.equal(isAllowedMimeType("image/webp"), true);
    assert.equal(MAX_MEDIA_FILE_BYTES, 10 * 1024 * 1024);
  });

  it("detects PNG and JPEG magic bytes accurately", () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpgHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const svgText = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    assert.equal(detectImageFormatFromBytes(pngHeader), "png");
    assert.equal(detectImageFormatFromBytes(jpgHeader), "jpg");
    assert.equal(detectImageFormatFromBytes(svgText), null);
  });
});

describe("Form State Isolation & Stale-Closure Regression Checks", () => {
  it("AcceptedStudentsManager starts new records with empty photoUrl and uses atomic onChangeMedia", async () => {
    const src = await fs.readFile(
      path.resolve(process.cwd(), "src/components/admin/editors/AcceptedStudentsManager.tsx"),
      "utf8",
    );
    assert.equal(src.includes('mediaAssets.find((a) => a.category === "testimonials")'), false);
    assert.ok(src.includes('photoUrl: ""'));
    assert.ok(src.includes("onChangeMedia={"));
    assert.ok(src.includes("createSessionKey"));
  });

  it("No CMS editor uses stale object-spread setState inside MediaPicker callbacks", async () => {
    const editorsDir = path.resolve(process.cwd(), "src/components/admin/editors");
    const files = await fs.readdir(editorsDir);
    for (const file of files) {
      if (!file.endsWith(".tsx")) continue;
      const content = await fs.readFile(path.join(editorsDir, file), "utf8");
      assert.equal(
        /onChangeUrl=\{[^}]*set(?:Editing|FormState|OfficeForm|DestForm)\(\{\s*\.\.\./.test(content),
        false,
        `${file} still has a stale-closure object spread in onChangeUrl`,
      );
      assert.equal(
        /onChangePublicId=\{[^}]*set(?:Editing|FormState|OfficeForm|DestForm|Values)\(\{\s*\.\.\./.test(content),
        false,
        `${file} still has a stale-closure object spread in onChangePublicId`,
      );
    }
  });
});

describe("CMS & Frontend Consistency Checks", () => {
  it("Accepted Students CTA never appends testimonial or student counts", async () => {
    const src = await fs.readFile(
      path.resolve(process.cwd(), "src/components/sections/TestimonialsSection.tsx"),
      "utf8",
    );
    assert.equal(src.includes("Read All ${testimonials.length}"), false);
    assert.ok(src.includes('"View All"'));
  });

  it("VideoFacade supports optional custom thumbnailUrl without altering YouTube playback", async () => {
    const src = await fs.readFile(
      path.resolve(process.cwd(), "src/components/ui/VideoFacade.tsx"),
      "utf8",
    );
    assert.ok(src.includes("thumbnailUrl?: string"));
    assert.ok(src.includes("https://www.youtube-nocookie.com/embed/${youtubeId}"));
  });

  it("CardGrid centers incomplete card rows with flex-wrap justify-center", async () => {
    const src = await fs.readFile(
      path.resolve(process.cwd(), "src/components/ui/CardGrid.tsx"),
      "utf8",
    );
    assert.ok(src.includes("flex-wrap justify-center"));
  });
});
