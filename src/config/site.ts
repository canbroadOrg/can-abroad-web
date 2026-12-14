/**
 * Technical application configuration (non-CMS).
 * All business content, contact numbers, addresses, and media come exclusively from TiDB Cloud.
 */

export const PRODUCTION_SITE_URL = "https://www.canbroadinfo.com";

const rawUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/$/, "");

function isLocalhostUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

/**
 * Normalizes a candidate site URL to the canonical production URL when targeting canbroadinfo.com,
 * ensuring HTTPS and the `www.` subdomain are always preserved.
 */
export function normalizeSiteUrl(candidate?: string | null): string {
  const trimmed = (candidate ?? "").trim().replace(/\/$/, "");
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname === "canbroadinfo.com" || parsed.hostname === "www.canbroadinfo.com") {
      return PRODUCTION_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return "";
  }
}

/**
 * Resolves the active base URL for canonicals, Open Graph, robots.txt, and sitemap.xml.
 * - In production: never emits localhost or non-www canbroadinfo.com; defaults to https://www.canbroadinfo.com.
 * - In development: respects NEXT_PUBLIC_SITE_URL (e.g. http://localhost:3000) for local testing.
 */
export function resolveSiteUrl(dbSiteUrl?: string | null): string {
  const normalizedDb = normalizeSiteUrl(dbSiteUrl);
  const normalizedEnv = normalizeSiteUrl(rawUrl);

  if (process.env.NODE_ENV === "production") {
    if (normalizedDb && !isLocalhostUrl(normalizedDb)) return normalizedDb;
    if (normalizedEnv && !isLocalhostUrl(normalizedEnv)) return normalizedEnv;
    return PRODUCTION_SITE_URL;
  }

  return normalizedEnv || normalizedDb || PRODUCTION_SITE_URL;
}

export const appConfig = {
  /** Raw NEXT_PUBLIC_SITE_URL from environment (trimmed, no trailing slash). */
  envSiteUrl: normalizeSiteUrl(rawUrl),
  /** Safe metadataBase URL for Next.js root layout (never localhost in production). */
  metadataBaseUrl: resolveSiteUrl(),
  defaultLocale: "en_IN",
} as const;
