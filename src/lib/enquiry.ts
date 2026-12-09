import type { EnquiryPayload, EnquiryResult } from "@/types";

export interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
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
  const name = (values.name ?? "").trim();
  if (!name) errors.name = "Please enter your full name.";
  else if (name.length < 2) errors.name = "Your name should be at least 2 characters.";
  else if (name.length > 140) errors.name = "Name must be 140 characters or fewer.";

  const email = (values.email ?? "").trim();
  if (!email) errors.email = "Please enter your email address.";
  else if (email.length > 190 || !EMAIL_RE.test(email))
    errors.email = "Enter a valid email address, e.g. name@example.com.";

  const phone = (values.phone ?? "").trim();
  if (!phone) errors.phone = "Please enter your phone number.";
  else if (!isValidPhone(phone))
    errors.phone = "Enter a valid phone number with 10-15 digits (country code optional).";

  const message = (values.message ?? "").trim();
  if (message.length > 2000) {
    errors.message = "Message must be 2000 characters or fewer.";
  }

  return errors;
}

export async function submitEnquiry(payload: EnquiryPayload): Promise<EnquiryResult> {
  const response = await fetch("/api/enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data: Partial<EnquiryResult> | null = null;
  try {
    data = (await response.json()) as Partial<EnquiryResult>;
  } catch {
    data = null;
  }

  if (!response.ok || !data?.ok) {
    return {
      ok: false,
      mode: "live",
      message:
        data?.message ||
        "We could not submit your enquiry right now. Please try again or call our hotline directly.",
    };
  }

  return {
    ok: true,
    mode: "live",
    enquiryId: data.enquiryId,
    message:
      data.message ||
      "Thank you! Your study abroad enquiry has been received by our Calicut counselling team.",
  };
}
