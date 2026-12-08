import { contact } from "@/config/site";

/** WhatsApp deep link to the primary number with an optional prefilled message. */
export function whatsappLink(message: string = contact.whatsapp.defaultMessage): string {
  return `${contact.whatsapp.url}?text=${encodeURIComponent(message)}`;
}

export const telPrimary = contact.primary.tel;
export const telSecondary = contact.secondary.tel;
export const mailtoLink = `mailto:${contact.email}`;
