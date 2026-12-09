export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 2 && slug.length <= 160;
}

export function validateImageUrl(value: string, required = true): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? "Image path or URL is required." : null;
  }
  if (trimmed.length > 500) {
    return "Image URL must be 500 characters or fewer.";
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    if (/\s/.test(trimmed)) return "Local image path must not contain spaces.";
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "Image URL must use https://, http://, or a relative /images/ path.";
    }
    return null;
  } catch {
    return "Enter a valid relative path (e.g. /images/...) or https:// URL.";
  }
}

export function validateOptionalHttpUrl(value: string, label = "URL"): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 500) return `${label} must be 500 characters or fewer.`;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return `${label} must start with https:// or http://.`;
    }
    return null;
  } catch {
    return `${label} must be a valid URL.`;
  }
}

export function validateOptionalHref(value: string, label = "Link URL"): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return null;
  if (trimmed.startsWith("#")) return null;
  return validateOptionalHttpUrl(trimmed, label);
}

export function parsePositiveInt(raw: unknown): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export function parseNonNegativeInt(raw: unknown, fallback = 0): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.trunc(num));
}
