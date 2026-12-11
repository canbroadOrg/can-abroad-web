import { NextResponse, type NextRequest } from "next/server";
import {
  AdminAuthError,
  assertSameOriginRequest,
  authenticateAdminLogin,
} from "@/lib/auth";
import { isDatabaseConnectionError } from "@/lib/admin-db-guard";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  try {
    await assertSameOriginRequest();

    const body = (await request.json().catch(() => null)) as
      | { email?: unknown; password?: unknown }
      | null;

    if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
      return NextResponse.json(
        { ok: false, message: "Email and password are required." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const result = await authenticateAdminLogin(body.email, body.password);
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, message: result.message },
        { status: result.status, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { ok: true, admin: result.admin },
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
      "[api/admin/auth/login] Login handler error:",
      err instanceof Error ? err.message : String(err),
    );
    if (isDatabaseConnectionError(err)) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Unable to connect to the database. Please check the database connection and try again.",
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { ok: false, message: "Authentication service error." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
