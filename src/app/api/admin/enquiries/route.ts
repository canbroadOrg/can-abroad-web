import { connection, NextResponse, type NextRequest } from "next/server";
import { AdminAuthError, requireAdminAction } from "@/lib/auth";
import { listEnquiriesForAdmin } from "@/lib/queries/enquiries";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: NextRequest) {
  await connection();
  try {
    await requireAdminAction();
    const { searchParams } = request.nextUrl;
    const search = (searchParams.get("search") ?? "").trim();
    const status = (searchParams.get("status") ?? "all").trim() || "all";
    const destination = (searchParams.get("destination") ?? "all").trim() || "all";
    const parsedPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const data = await listEnquiriesForAdmin({
      search: search || undefined,
      status,
      destination,
      page,
      pageSize: 20,
    });

    return NextResponse.json(
      { ok: true, data },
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
      "[api/admin/enquiries] GET error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, message: "Failed to load enquiries." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

