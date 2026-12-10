export const MEDIA_DEFAULTS = {
  logo: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png",
  logoWhite: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png",
  graduation: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg",
  heroStudentCutout: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png",
  heroStudentLegacy: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg",
  counsellingOffice: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg",
  universityCampus: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg",
  courseAdvice: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg",
  blogBenefits: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg",
  destinationUk: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg",
  testimonialAmal: "https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png",
};

export type ImageOptimizationPreset =
  | "hero"
  | "card"
  | "avatar"
  | "logo"
  | "thumbnail"
  | "original";

const PRESET_TRANSFORMS: Record<ImageOptimizationPreset, string> = {
  hero: "f_auto,q_auto,c_limit,w_1600",
  card: "f_auto,q_auto,c_limit,w_1000",
  avatar: "f_auto,q_auto,c_limit,w_900",
  logo: "f_auto,q_auto,c_limit,w_600",
  thumbnail: "f_auto,q_auto,c_limit,w_480",
  original: "f_auto,q_auto",
};

const CLOUDINARY_UPLOAD_SEGMENT = "/image/upload/";

export function isCloudinaryUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed.startsWith("https://")) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.hostname === "res.cloudinary.com" && parsed.pathname.includes(CLOUDINARY_UPLOAD_SEGMENT);
  } catch {
    return false;
  }
}

/**
 * Applies non-destructive Cloudinary delivery transformations (`f_auto,q_auto,c_limit,w_...`)
 * for Cloudinary URLs while leaving local `/images/...` assets and non-Cloudinary URLs unchanged.
 * Uses `c_limit` so aspect ratios, `object-fit`, and `object-position` framing are strictly preserved.
 */
export function getOptimizedImageSrc(
  src: string,
  preset: ImageOptimizationPreset = "card",
): string {
  const trimmed = src.trim();
  if (!trimmed || !isCloudinaryUrl(trimmed)) {
    return src;
  }

  const idx = trimmed.indexOf(CLOUDINARY_UPLOAD_SEGMENT);
  if (idx === -1) return src;

  const prefix = trimmed.slice(0, idx + CLOUDINARY_UPLOAD_SEGMENT.length);
  const rest = trimmed.slice(idx + CLOUDINARY_UPLOAD_SEGMENT.length);

  // Do not double-transform if URL already starts with a transformation or version+transform segment
  const firstSegment = rest.split("/")[0] ?? "";
  if (
    firstSegment.includes(",") ||
    /^(?:[a-z]{1,3}_[^/]+)$/.test(firstSegment)
  ) {
    return trimmed;
  }

  return `${prefix}${PRESET_TRANSFORMS[preset]}/${rest}`;
}
