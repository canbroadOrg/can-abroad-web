import type { EnquiryPayload, EnquiryResult } from "@/types";

export interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Accepts +91 / 0 prefixes, spaces and dashes; requires 10-15 digits overall. */
export function isValidPhone(value: string): boolean {
  const cleaned = value.replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(cleaned)) return false;
  const digits = cleaned.replace(/^\+/, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function validateEnquiry(values: EnquiryPayload): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = "Please enter your full name.";
  else if (name.length < 2) errors.name = "Your name should be at least 2 characters.";

  const email = values.email.trim();
  if (!email) errors.email = "Please enter your email address.";
  else if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address, e.g. name@example.com.";

  const phone = values.phone.trim();
  if (!phone) errors.phone = "Please enter your phone number.";
  else if (!isValidPhone(phone))
    errors.phone = "Enter a valid phone number with 10-15 digits (country code optional).";

  return errors;
}

/**
 * FRONTEND-ONLY STUB.
 *
 * Nothing is transmitted, stored or emailed. When the Node.js backend is ready,
 * replace the body with a `fetch("/api/enquiries", { method: "POST", ... })` call
 * and return `{ ok, mode: "live", message }`. The EnquiryForm already handles
 * both `demo` and `live` results, so no UI changes should be required.
 */
export async function submitEnquiry(payload: EnquiryPayload): Promise<EnquiryResult> {
  void payload;
  await new Promise((resolve) => setTimeout(resolve, 600));
  return {
    ok: true,
    mode: "demo",
    message:
      "Demo mode: this form is not connected to a backend yet, so your details were not sent or saved.",
  };
}
