import type { MetadataRoute } from "next";
import { appConfig } from "@/config/site";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicSiteSettings } from "@/lib/queries/settings";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const { data: settings, dbAvailable } = await getPublicSiteSettings();
  const baseUrl = (dbAvailable ? settings?.siteUrl : "") || appConfig.envSiteUrl;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/"],
    },
    ...(baseUrl ? { sitemap: `${baseUrl}/sitemap.xml` } : {}),
  };
}
