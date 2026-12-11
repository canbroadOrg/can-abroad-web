/**
 * Pure URL-building utilities for contact links.
 * All phone numbers, emails, and WhatsApp numbers must come from the database.
 */

/**
 * Builds a WhatsApp deep link using the provided URL and optional pre-filled message.
 * Returns "#" when no valid WhatsApp URL is provided.
 */
export function buildWhatsappLink(whatsappUrl: string, message = ""): string {
  const trimmed = whatsappUrl.trim();
  if (!trimmed || trimmed === "#") return "#";
  const cleanBase = trimmed.replace(/\?.*$/, "");
  if (!message.trim()) return cleanBase;
  return `${cleanBase}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a sanitized tel: link from a phone digit string.
 * Returns "#" when no digits are provided.
 */
export function buildTelLink(digits: string): string {
  const cleaned = digits.replace(/[^\d]/g, "");
  return cleaned ? `tel:+${cleaned}` : "#";
}

/** WhatsApp deep link helper. */
export function whatsappLink(message: string, baseUrl: string): string {
  return buildWhatsappLink(baseUrl, message);
}
