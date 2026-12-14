import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/config/site";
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
  const baseUrl = resolveSiteUrl(dbAvailable ? settings?.siteUrl : undefined);

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
