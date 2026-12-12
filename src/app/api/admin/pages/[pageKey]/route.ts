import { connection, NextResponse, type NextRequest } from "next/server";
import { AdminAuthError, requireAdminAction } from "@/lib/auth";
import { getPageSectionsForAdmin } from "@/lib/queries/pages";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ pageKey: string }> },
) {
  await connection();
  try {
    await requireAdminAction();
    const { pageKey } = await context.params;
    const cleanKey = pageKey.trim().toLowerCase();
    if (!cleanKey || !/^[a-z0-9-]+$/.test(cleanKey)) {
      return NextResponse.json(
        { ok: false, message: "Invalid page key." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const sections = await getPageSectionsForAdmin(cleanKey);
    return NextResponse.json(
      { ok: true, pageKey: cleanKey, sections },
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
      "[api/admin/pages/[pageKey]] GET error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, message: "Failed to load page sections." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

