import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { MEDIA_DEFAULTS } from "@/lib/cloudinary-url";

interface BuildMetadataInput {
  title: string;
  description: string;
  /** Path beginning with "/" - used for canonical + og:url. */
  path: string;
  image?: string;
  imageAlt?: string;
  noIndex?: boolean;
  siteName?: string;
  locale?: string;
}

/** Builds consistent page metadata (title, description, canonical, Open Graph, Twitter). */
export function buildMetadata({
  title,
  description,
  path,
  image = MEDIA_DEFAULTS.graduation,
  imageAlt,
  noIndex = false,
  siteName = siteConfig.name,
  locale = siteConfig.locale,
}: BuildMetadataInput): Metadata {
  const fullTitle = path === "/" ? title : `${title} | ${siteName}`;
  const resolvedAlt = imageAlt || `${siteName} - ${title}`;

  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName,
      locale,
      type: "website",
      images: [{ url: image, alt: resolvedAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}
