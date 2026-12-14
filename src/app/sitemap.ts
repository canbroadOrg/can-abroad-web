import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/config/site";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { getIndexablePageRoutesForSitemap } from "@/lib/queries/pages";
import { getDestinationSitemapEntries } from "@/lib/queries/destinations";
import { getServiceSitemapEntries } from "@/lib/queries/services";
import { getBlogSitemapEntries } from "@/lib/queries/blogs";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return [];
  }

  const [settingsRes, pagesRes, destRes, svcRes, blogRes] = await Promise.all([
    getPublicSiteSettings(),
    getIndexablePageRoutesForSitemap(),
    getDestinationSitemapEntries(),
    getServiceSitemapEntries(),
    getBlogSitemapEntries(),
  ]);

  if (
    !settingsRes.dbAvailable ||
    !pagesRes.dbAvailable ||
    !destRes.dbAvailable ||
    !svcRes.dbAvailable ||
    !blogRes.dbAvailable
  ) {
    return [];
  }

  const baseUrl = resolveSiteUrl(settingsRes.data?.siteUrl);
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  const pushUnique = (entry: MetadataRoute.Sitemap[number]) => {
    if (seen.has(entry.url)) return;
    seen.add(entry.url);
    entries.push(entry);
  };

  for (const page of pagesRes.data) {
    const normalizedPath = page.routePath === "/" ? "" : page.routePath;
    pushUnique({
      url: `${baseUrl}${normalizedPath}`,
      ...(page.updatedAt ? { lastModified: page.updatedAt } : {}),
      changeFrequency: page.routePath === "/" ? "weekly" : "monthly",
      priority: page.routePath === "/" ? 1 : 0.8,
    });
  }

  for (const d of destRes.data) {
    pushUnique({
      url: `${baseUrl}/destinations/${d.slug}`,
      ...(d.updatedAt ? { lastModified: d.updatedAt } : {}),
      changeFrequency: "monthly",
      priority: 0.75,
    });
  }

  for (const s of svcRes.data) {
    pushUnique({
      url: `${baseUrl}/services/${s.slug}`,
      ...(s.updatedAt ? { lastModified: s.updatedAt } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const b of blogRes.data) {
    pushUnique({
      url: `${baseUrl}/blog/${b.slug}`,
      ...(b.updatedAt ? { lastModified: b.updatedAt } : {}),
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  return entries;
}
