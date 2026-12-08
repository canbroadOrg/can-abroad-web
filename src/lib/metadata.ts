import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

interface BuildMetadataInput {
  title: string;
  description: string;
  /** Path beginning with "/" - used for canonical + og:url. */
  path: string;
  image?: string;
  noIndex?: boolean;
}

/** Builds consistent page metadata (title, description, canonical, Open Graph, Twitter). */
export function buildMetadata({
  title,
  description,
  path,
  image = "/images/hero/graduation.jpg",
  noIndex = false,
}: BuildMetadataInput): Metadata {
  const fullTitle = path === "/" ? title : `${title} | ${siteConfig.name}`;
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: "website",
      images: [{ url: image, alt: `${siteConfig.name} - ${title}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}
