import type { MetadataRoute } from "next";
import { appConfig } from "@/config/site";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveServices } from "@/lib/queries/services";
import { getPublishedBlogPosts } from "@/lib/queries/blogs";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return [];
  }

  const [settingsRes, destRes, svcRes, blogRes] = await Promise.all([
    getPublicSiteSettings(),
    getActiveDestinations(),
    getActiveServices(),
    getPublishedBlogPosts(),
  ]);

  if (
    !settingsRes.dbAvailable ||
    !settingsRes.data ||
    !destRes.dbAvailable ||
    !svcRes.dbAvailable ||
    !blogRes.dbAvailable
  ) {
    return [];
  }

  const baseUrl = settingsRes.data.siteUrl || appConfig.envSiteUrl;
  if (!baseUrl) {
    return [];
  }

  const staticPaths = [
    "",
    "/about",
    "/destinations",
    "/services",
    "/courses",
    "/universities",
    "/success-stories",
    "/intakes",
    "/events",
    "/blog",
    "/contact",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.8,
  }));

  for (const d of destRes.data) {
    entries.push({
      url: `${baseUrl}/destinations/${d.slug}`,
      changeFrequency: "monthly",
      priority: 0.75,
    });
  }
  for (const s of svcRes.data) {
    entries.push({
      url: `${baseUrl}/services/${s.slug}`,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }
  for (const b of blogRes.data) {
    entries.push({
      url: `${baseUrl}/blog/${b.slug}`,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  return entries;
}
