import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { query } from "@/lib/db";

/**
 * Runs a single lightweight `SELECT 1` per request (memoized via React `cache()`).
 * Never caches failures across requests, preventing stale `"use cache"` data from
 * masking an active database outage.
 */
export const checkRequestDatabaseAvailability = cache(async (): Promise<boolean> => {
  try {
    await query("SELECT 1");
    return true;
  } catch (err) {
    console.error(
      "[db-availability] Database connectivity check failed:",
      err instanceof Error ? err.message : String(err),
    );
    return false;
  }
});

/**
 * Defers rendering to request time via `connection()` (required for Next.js 16
 * `cacheComponents` so prerendered/cached shells never mask a live DB outage)
 * and verifies live database connectivity once per request.
 */
export async function requireLiveDatabaseForRequest(): Promise<boolean> {
  await connection();
  return checkRequestDatabaseAvailability();
}
