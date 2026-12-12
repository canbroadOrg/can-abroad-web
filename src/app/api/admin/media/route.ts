import { connection, NextResponse, type NextRequest } from "next/server";
import { AdminAuthError, requireAdminAction } from "@/lib/auth";
import {
  getCloudinaryConfigStatus,
  listCloudinaryResourcesInCanbroad,
} from "@/lib/cloudinary";
import { listLocalMediaAssets } from "@/lib/media-library";
import {
  listMediaAssetsForAdmin,
  listMediaAssetsForPicker,
  syncCloudinaryResourcesToDb,
} from "@/lib/queries/media";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: NextRequest) {
  await connection();
  try {
    const admin = await requireAdminAction();
    const { searchParams } = request.nextUrl;

    const search = searchParams.get("search") ?? "";
    const category = searchParams.get("category") ?? "all";
    const sortParam = searchParams.get("sort");
    const sort =
      sortParam === "oldest" || sortParam === "name" ? sortParam : "newest";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? 24) || 24));
    const includeLocal = searchParams.get("includeLocal") === "1";
    const shouldSync = searchParams.get("sync") === "1";
    const forPicker = searchParams.get("forPicker") === "1";

    const cloudinaryStatus = getCloudinaryConfigStatus();
    let syncWarning: string | null = null;

    if (shouldSync && cloudinaryStatus.configured) {
      try {
        const remote = await listCloudinaryResourcesInCanbroad(500);
        await syncCloudinaryResourcesToDb(remote, admin.adminId);
      } catch (err) {
        syncWarning =
          err instanceof Error ? err.message : "Failed to sync assets from Cloudinary.";
      }
    }

    const [mediaResult, localAssets] = await Promise.all([
      forPicker
        ? listMediaAssetsForPicker(pageSize).then((items) => ({
            items,
            total: items.length,
            page: 1,
            pageSize,
            totalPages: 1,
          }))
        : listMediaAssetsForAdmin({ search, category, sort, page, pageSize }),
      includeLocal ? listLocalMediaAssets() : Promise.resolve(undefined),
    ]);

    return NextResponse.json(
      {
        ok: true,
        ...mediaResult,
        ...(localAssets ? { localAssets } : {}),
        cloudinary: {
          configured: cloudinaryStatus.configured,
          cloudName: cloudinaryStatus.cloudName,
          missing: cloudinaryStatus.missing,
        },
        syncWarning,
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
      "[api/admin/media] GET error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, message: "Failed to load media assets." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
