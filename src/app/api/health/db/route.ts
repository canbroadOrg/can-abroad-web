import { connection, NextResponse } from "next/server";
import { testDatabaseConnection } from "@/lib/db";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

/**
 * Live server-side database connectivity check endpoint.
 * Never caches results at build time and never returns database credentials.
 */
export async function GET() {
  await connection();

  try {
    const result = await testDatabaseConnection();
    const isProd = process.env.NODE_ENV === "production";

    return NextResponse.json(
      isProd
        ? {
            ok: result.ok,
            status: result.ok ? "connected" : "unhealthy",
            latencyMs: result.latencyMs,
          }
        : {
            ok: result.ok,
            status: result.ok ? "connected" : "unhealthy",
            database: result.databaseName,
            serverVersion: result.serverVersion,
            databaseCharset: result.databaseCharset,
            databaseCollation: result.databaseCollation,
            tableCount: result.tableCount,
            latencyMs: result.latencyMs,
          },
      { status: result.ok ? 200 : 503, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown database error";
    console.error("[api/health/db] Database connection check failed:", reason);

    return NextResponse.json(
      {
        ok: false,
        status: "error",
        message: "Database connection failed",
      },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
