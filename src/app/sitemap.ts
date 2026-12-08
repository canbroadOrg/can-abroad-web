import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { blogPosts } from "@/data/blogs";
import { destinations } from "@/data/destinations";
import { services } from "@/data/services";

export default function sitemap(): MetadataRoute.Sitemap {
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
    url: `${siteConfig.url}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.8,
  }));

  for (const d of destinations) {
    entries.push({
      url: `${siteConfig.url}/destinations/${d.slug}`,
      changeFrequency: "monthly",
      priority: 0.75,
    });
  }
  for (const s of services) {
    entries.push({
      url: `${siteConfig.url}/services/${s.slug}`,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }
  for (const b of blogPosts) {
    entries.push({
      url: `${siteConfig.url}/blog/${b.slug}`,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  return entries;
}
