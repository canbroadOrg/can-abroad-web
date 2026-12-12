import { revalidatePath, revalidateTag, updateTag } from "next/cache";

export const CACHE_TAGS = {
  settings: "canbroad:settings",
  offices: "canbroad:offices",
  stats: "canbroad:stats",
  pages: "canbroad:pages",
  metadata: "canbroad:metadata",
  destinations: "canbroad:destinations",
  services: "canbroad:services",
  intakes: "canbroad:intakes",
  testimonials: "canbroad:testimonials",
  acceptedStudents: "canbroad:accepted_students",
  blogs: "canbroad:blogs",
  universities: "canbroad:universities",
  courses: "canbroad:courses",
  events: "canbroad:events",
  navigation: "canbroad:navigation",
  media: "canbroad:media",
} as const;

export function destinationTag(slug: string): string {
  return `canbroad:destination:${slug}`;
}

export function serviceTag(slug: string): string {
  return `canbroad:service:${slug}`;
}

export function blogTag(slug: string): string {
  return `canbroad:blog:${slug}`;
}

export function pageSectionTag(pageKey: string): string {
  return `canbroad:page:${pageKey}`;
}

export function pageMetaTag(routePath: string): string {
  return `canbroad:metadata:${routePath}`;
}

/**
 * Invalidates public Next.js Cache Components caches immediately after an admin mutation.
 * - Use mode="action" (default) inside Server Actions -> calls updateTag() for instant read-your-own-writes.
 * - Use mode="route" inside Route Handlers -> calls revalidateTag(tag, { expire: 0 }).
 */
export function invalidatePublicCaches(
  tags: string[],
  paths: string[] = [],
  mode: "action" | "route" = "action",
): void {
  const uniqueTags = Array.from(new Set(tags.filter(Boolean)));
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));

  for (const tag of uniqueTags) {
    if (mode === "action") {
      updateTag(tag);
    } else {
      revalidateTag(tag, { expire: 0 });
    }
  }

  for (const p of uniquePaths) {
    revalidatePath(p);
  }

  // Keep the admin dashboard summary fresh after any CMS mutation without polling on tab switches.
  if (mode === "action") {
    revalidatePath("/admin");
  }
}

const PAGE_KEY_TO_ROUTE: Record<string, string> = {
  home: "/",
  about: "/about",
  destinations: "/destinations",
  services: "/services",
  courses: "/courses",
  universities: "/universities",
  "success-stories": "/success-stories",
  intakes: "/intakes",
  events: "/events",
  blog: "/blog",
  contact: "/contact",
};

export function routeForPageKey(pageKey: string): string {
  return PAGE_KEY_TO_ROUTE[pageKey] ?? "/";
}
