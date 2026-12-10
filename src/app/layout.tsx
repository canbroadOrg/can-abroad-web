import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Outfit, Playfair_Display } from "next/font/google";
import { MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { data: settings } = await getPublicSiteSettings();
  const baseUrl = settings.siteUrl || "https://www.canbroadinfo.com";

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: `${settings.companyName} | Overseas Education Consultancy`,
      template: `%s | ${settings.companyName}`,
    },
    description: settings.companyDescription,
    openGraph: {
      type: "website",
      locale: settings.locale || "en_IN",
      siteName: settings.companyName,
      title: `${settings.companyName} | ${settings.tagline}`,
      description: settings.companyDescription,
      images: [
        {
          url: MEDIA_DEFAULTS.graduation,
          alt: `${settings.companyName} overseas education consultancy`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${settings.companyName} | ${settings.tagline}`,
      description: settings.companyDescription,
      images: [MEDIA_DEFAULTS.graduation],
    },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${playfair.variable} antialiased`}>
      <body className="flex min-h-screen flex-col bg-white text-body">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
