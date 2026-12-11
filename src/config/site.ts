/**
 * Technical application configuration (non-CMS).
 * All business content, contact numbers, addresses, and media come exclusively from TiDB Cloud.
 */

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";

export const appConfig = {
  /** Base URL from environment for canonical/metadata resolution when DB settings are unavailable. */
  envSiteUrl: rawUrl.replace(/\/$/, ""),
  defaultLocale: "en_IN",
} as const;
