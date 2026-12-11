import type { Metadata } from "next";
import { appConfig } from "@/config/site";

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

/** Builds consistent page metadata (title, description, canonical, Open Graph, Twitter) from DB values. */
export function buildMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
  noIndex = false,
  siteName = "CANBROAD",
  locale = appConfig.defaultLocale,
}: BuildMetadataInput): Metadata {
  const fullTitle = path === "/" ? title : `${title} | ${siteName}`;
  const resolvedAlt = imageAlt || `${siteName} - ${title}`;
  const images = image ? [{ url: image, alt: resolvedAlt }] : undefined;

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
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
