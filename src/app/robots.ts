import type { MetadataRoute } from "next";
import { getPublicSiteSettings } from "@/lib/queries/settings";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { data: settings } = await getPublicSiteSettings();
  const baseUrl = settings.siteUrl || "https://www.canbroadinfo.com";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
