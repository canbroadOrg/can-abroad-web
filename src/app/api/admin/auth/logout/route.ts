import { NextResponse } from "next/server";
import {
  AdminAuthError,
  assertSameOriginRequest,
  revokeCurrentAdminSession,
} from "@/lib/auth";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function POST() {
  try {
    await assertSameOriginRequest();
    await revokeCurrentAdminSession();
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, message: err.message },
        { status: err.status, headers: NO_STORE_HEADERS },
      );
    }
    console.error(
      "[api/admin/auth/logout] Logout handler error:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { ok: false, message: "Failed to log out." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
