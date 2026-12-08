import type { Metadata } from "next";
import { buildMetadata } from "@/lib/metadata";
import { HeroSection } from "@/components/sections/HeroSection";
import { DestinationsSection } from "@/components/sections/DestinationsSection";
import { StatsResultsSection } from "@/components/sections/StatsResultsSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { PartnersAboutSection } from "@/components/sections/PartnersAboutSection";
import { CoursesCtaSection } from "@/components/sections/CoursesCtaSection";
import { IntakesSection } from "@/components/sections/IntakesSection";
import { BlogAndUpdatesSection } from "@/components/sections/BlogAndUpdatesSection";
import { OfficeContactSection } from "@/components/sections/OfficeContactSection";

export const metadata: Metadata = buildMetadata({
  title: "CANBROAD | Overseas Education Consultancy in Calicut, Kerala",
  description:
    "CANBROAD helps ambitious students pursue study abroad opportunities across the UK, Canada, France, Australia, USA, Germany, Switzerland and Poland with counselling, applications, visa and accommodation guidance.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <DestinationsSection />
      <StatsResultsSection />
      <TestimonialsSection />
      <ServicesSection />
      <PartnersAboutSection />
      <CoursesCtaSection />
      <IntakesSection />
      <BlogAndUpdatesSection />
      <OfficeContactSection />
    </>
  );
}
