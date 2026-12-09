import type { MetadataRoute } from "next";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveServices } from "@/lib/queries/services";
import { getPublishedBlogPosts } from "@/lib/queries/blogs";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settingsRes, destRes, svcRes, blogRes] = await Promise.all([
    getPublicSiteSettings(),
    getActiveDestinations(),
    getActiveServices(),
    getPublishedBlogPosts(),
  ]);

  const baseUrl = settingsRes.data.siteUrl || "https://www.canbroadinfo.com";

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
