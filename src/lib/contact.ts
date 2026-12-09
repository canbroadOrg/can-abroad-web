import { contact } from "@/config/site";

/**
 * Builds a WhatsApp deep link using the configured URL/digits and message.
 */
export function buildWhatsappLink(
  whatsappUrl: string = contact.whatsapp.url,
  message: string = contact.whatsapp.defaultMessage,
): string {
  const cleanBase = whatsappUrl.replace(/\?.*$/, "");
  return `${cleanBase}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a sanitized tel: link from a phone digit string.
 */
export function buildTelLink(digits: string): string {
  const cleaned = digits.replace(/[^\d]/g, "");
  return cleaned ? `tel:+${cleaned}` : contact.primary.tel;
}

/** WhatsApp deep link helper compatible with legacy callers. */
export function whatsappLink(
  message: string = contact.whatsapp.defaultMessage,
  baseUrl: string = contact.whatsapp.url,
): string {
  return buildWhatsappLink(baseUrl, message);
}

export const telPrimary = contact.primary.tel;
export const telSecondary = contact.secondary.tel;
export const mailtoLink = `mailto:${contact.email}`;
