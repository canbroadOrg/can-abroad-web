import type { NavLink } from "@/types";
import { destinations } from "@/data/destinations";
import { services } from "@/data/services";

/**
 * Primary navigation, modelled on the reference: a short list of top-level links plus
 * two CTA buttons. Study Destinations / Services / More open simple dropdowns.
 */
export const mainNav: NavLink[] = [
  {
    label: "Study Destinations",
    href: "/destinations",
    children: destinations.map((d) => ({ label: d.name, href: `/destinations/${d.slug}` })),
  },
  { label: "Find Your Course", href: "/courses" },
  {
    label: "Our Services",
    href: "/services",
    children: services.map((s) => ({ label: s.title, href: `/services/${s.slug}` })),
  },
  { label: "About Us", href: "/about" },
  {
    label: "More",
    href: "/universities",
    children: [
      { label: "University Partners", href: "/universities" },
      { label: "Success Stories", href: "/success-stories" },
      { label: "Upcoming Intakes", href: "/intakes" },
      { label: "Events", href: "/events" },
      { label: "Blog & News", href: "/blog" },
    ],
  },
];

export const headerCtas = {
  secondary: { label: "Contact Us", href: "/contact" },
  primary: { label: "Free Counselling", href: "/contact#enquiry" },
} as const;

export const footerLinks = {
  explore: [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/about" },
    { label: "Find Your Course", href: "/courses" },
    { label: "University Partners", href: "/universities" },
    { label: "Success Stories", href: "/success-stories" },
    { label: "Upcoming Intakes", href: "/intakes" },
    { label: "Events", href: "/events" },
    { label: "Blog & News", href: "/blog" },
    { label: "Contact Us", href: "/contact" },
  ],
  destinations: destinations.map((d) => ({ label: d.name, href: `/destinations/${d.slug}` })),
  services: services.map((s) => ({ label: s.title, href: `/services/${s.slug}` })),
};
