/**
 * Central site + contact configuration.
 * Every phone number, email, address and URL used in the UI comes from here.
 */

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.canbroadinfo.com";

export const siteConfig = {
  name: "CANBROAD",
  legalName: "Canbroad Consultancy",
  tagline: "Navigating Your Global Education Journey",
  description:
    "CANBROAD is an overseas education consultancy in Calicut, Kerala, guiding students through course advice, counselling, university applications, visa assistance and accommodation for study abroad.",
  url: rawUrl.replace(/\/$/, ""),
  foundedLabel: "April 2021",
  locale: "en_IN",
} as const;

const primaryDigits = "917012535487";
const secondaryDigits = "919895226299";

export const contact = {
  primary: {
    display: "+91 70125 35487",
    tel: `tel:+${primaryDigits}`,
    digits: primaryDigits,
  },
  secondary: {
    display: "+91 98952 26299",
    tel: `tel:+${secondaryDigits}`,
    digits: secondaryDigits,
  },
  whatsapp: {
    url: `https://wa.me/${primaryDigits}`,
    defaultMessage: "Hello CANBROAD, I would like to know more about studying abroad.",
  },
  /** Email verified on the existing website (canbroadinfo.com). */
  email: "info@canbroad.com",
  address: {
    name: "Canbroad Consultancy",
    lines: [
      "68/1520, 2nd Floor, CM Mathew Brothers Arcade",
      "Near Westway Hotel, Chakkorathukulam",
      "Calicut - 673006, Kerala",
    ],
    locality: "Calicut",
    region: "Kerala",
    postalCode: "673006",
    country: "IN",
  },
} as const;

export const officeAddressOneLine = [contact.address.name, ...contact.address.lines].join(", ");

export const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${contact.address.name}, ${contact.address.lines.join(", ")}`,
)}`;

export const mapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
  `${contact.address.name}, ${contact.address.lines.join(", ")}`,
)}&output=embed`;

/** Video linked from the existing CANBROAD homepage ("Take a Tour"). */
export const tourVideo = {
  youtubeId: "VdnS0jLf2N4",
  watchUrl: "https://youtube.com/shorts/VdnS0jLf2N4",
} as const;
