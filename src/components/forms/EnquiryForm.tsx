"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Phone, Send } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { submitEnquiry, validateEnquiry, type FieldErrors } from "@/lib/enquiry";
import { cn } from "@/lib/utils";
import type { EnquiryPayload, EnquiryResult, PublicContactBundle } from "@/types";
import { Button } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/icons";

interface EnquiryFormProps {
  defaultDestination?: string;
  source?: string;
  className?: string;
  destinationsList?: { slug: string; name: string }[];
  studyLevelsList?: string[];
  contact?: PublicContactBundle;
}

const inputBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-body outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/20";

export function EnquiryForm({
  defaultDestination = "",
  source = "website",
  className,
  destinationsList = [],
  studyLevelsList = [],
  contact,
}: EnquiryFormProps) {
  const [values, setValues] = useState<EnquiryPayload>({
    name: "",
    email: "",
    phone: "",
    destination: defaultDestination,
    studyLevel: "",
    message: "",
    source,
    website: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FieldErrors, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<EnquiryResult | null>(null);

  const primaryTel = contact?.primaryTel || "";
  const primaryDisplay = contact?.primaryDisplay || "";
  const whatsappUrl = contact?.whatsappUrl || "";

  const updateField = <K extends keyof EnquiryPayload>(key: K, val: EnquiryPayload[K]) => {
    const next = { ...values, [key]: val };
    setValues(next);
    setSubmitError(null);
    if (key in touched) {
      const nextErrors = validateEnquiry(next);
      setErrors((prev) => ({ ...prev, [key]: nextErrors[key as keyof FieldErrors] }));
    }
  };

  const handleBlur = (field: keyof FieldErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validateEnquiry(values);
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const validation = validateEnquiry(values);
    setTouched({ name: true, email: true, phone: true, message: true });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const res = await submitEnquiry(values);
      if (res.ok) {
        setResult(res);
      } else {
        setSubmitError(res.message);
      }
    } catch {
      setSubmitError("Unable to reach the server right now. Please try again or call our hotline.");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummary = buildWhatsappLink(
    whatsappUrl,
    `Hello CANBROAD, my name is ${values.name || "a prospective student"}.${
      values.destination ? ` Preferred destination: ${values.destination}.` : ""
    }${values.studyLevel ? ` Level: ${values.studyLevel}.` : ""}${
      values.message ? ` Message: ${values.message}` : " Please guide me on studying abroad."
    }`,
  );

  if (result?.ok) {
    return (
      <div
        role="status"
        className={cn("rounded-2xl border border-navy/20 bg-surface p-6 md:p-8", className)}
      >
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-white">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-3">
            <h3 className="!text-2xl !font-medium text-navy-deep">Enquiry Received — Thank You!</h3>
            <p className="text-body">{result.message}</p>
            <div className="rounded-xl border border-line bg-white p-4 text-sm text-body">
              <p className="font-medium text-navy-deep">Submitted details:</p>
              <ul className="mt-2 space-y-1 text-muted">
                <li>Name: {values.name}</li>
                <li>Email: {values.email}</li>
                <li>Phone: {values.phone}</li>
                {values.destination && <li>Destination: {values.destination}</li>}
                {values.studyLevel && <li>Study Level: {values.studyLevel}</li>}
              </ul>
            </div>
            <p className="text-sm text-muted">
              Want an immediate conversation? Message us on WhatsApp or call our hotline directly:
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {whatsappUrl && whatsappUrl !== "#" && (
                <a
                  href={whatsappSummary}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm bg-whatsapp text-white hover:bg-whatsapp-dark"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Send via WhatsApp
                </a>
              )}
              {primaryTel && primaryTel !== "#" && primaryDisplay && (
                <a href={primaryTel} className="btn btn-sm btn-primary">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call {primaryDisplay}
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setSubmitError(null);
                  setValues({
                    name: "",
                    email: "",
                    phone: "",
                    destination: defaultDestination,
                    studyLevel: "",
                    message: "",
                    source,
                    website: "",
                  });
                  setTouched({});
                  setErrors({});
                }}
                className="btn btn-sm btn-outline"
              >
                Submit Another Enquiry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={cn("space-y-4", className)}>
      {/* Anti-spam honeypot field — hidden from real visitors */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="enquiry-website">Website</label>
        <input
          id="enquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website ?? ""}
          onChange={(e) => updateField("website", e.target.value)}
        />
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-brand-red/30 bg-brand-red/5 p-3.5 text-sm text-brand-red-dark"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <div>
        <label htmlFor="enquiry-name" className="mb-1.5 block text-sm font-medium text-navy-deep">
          Full Name <span className="text-brand-red">*</span>
        </label>
        <input
          id="enquiry-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          placeholder="Enter your full name"
          value={values.name}
          onChange={(e) => updateField("name", e.target.value)}
          onBlur={() => handleBlur("name")}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "enquiry-name-err" : undefined}
          className={cn(inputBase, errors.name ? "border-brand-red" : "border-line")}
        />
        {errors.name && (
          <p id="enquiry-name-err" className="mt-1 text-sm text-brand-red">
            {errors.name}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="enquiry-email" className="mb-1.5 block text-sm font-medium text-navy-deep">
            Email Address <span className="text-brand-red">*</span>
          </label>
          <input
            id="enquiry-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={values.email}
            onChange={(e) => updateField("email", e.target.value)}
            onBlur={() => handleBlur("email")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "enquiry-email-err" : undefined}
            className={cn(inputBase, errors.email ? "border-brand-red" : "border-line")}
          />
          {errors.email && (
            <p id="enquiry-email-err" className="mt-1 text-sm text-brand-red">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="enquiry-phone" className="mb-1.5 block text-sm font-medium text-navy-deep">
            Phone / WhatsApp Number <span className="text-brand-red">*</span>
          </label>
          <input
            id="enquiry-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            placeholder="Enter your phone or WhatsApp number"
            value={values.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            onBlur={() => handleBlur("phone")}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "enquiry-phone-err" : undefined}
            className={cn(inputBase, errors.phone ? "border-brand-red" : "border-line")}
          />
          {errors.phone && (
            <p id="enquiry-phone-err" className="mt-1 text-sm text-brand-red">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="enquiry-destination" className="mb-1.5 block text-sm font-medium text-navy-deep">
            Preferred Destination
          </label>
          <select
            id="enquiry-destination"
            name="destination"
            value={values.destination}
            onChange={(e) => updateField("destination", e.target.value)}
            className={cn(inputBase, "border-line")}
          >
            <option value="">Not decided yet</option>
            {destinationsList.map((d) => (
              <option key={d.slug} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="enquiry-level" className="mb-1.5 block text-sm font-medium text-navy-deep">
            Study Level
          </label>
          <select
            id="enquiry-level"
            name="studyLevel"
            value={values.studyLevel}
            onChange={(e) => updateField("studyLevel", e.target.value)}
            className={cn(inputBase, "border-line")}
          >
            <option value="">Select study level</option>
            {studyLevelsList.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
            <option value="Not sure yet">Not sure yet</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="enquiry-message" className="mb-1.5 block text-sm font-medium text-navy-deep">
          Message (Optional)
        </label>
        <textarea
          id="enquiry-message"
          name="message"
          rows={4}
          placeholder="Tell us about your academic background or preferred course..."
          value={values.message}
          onChange={(e) => updateField("message", e.target.value)}
          onBlur={() => handleBlur("message")}
          className={cn(inputBase, "resize-y", errors.message ? "border-brand-red" : "border-line")}
        />
        {errors.message && (
          <p className="mt-1 text-sm text-brand-red">{errors.message}</p>
        )}
      </div>

      <div className="pt-2">
        <Button type="submit" variant="accent" size="md" disabled={submitting} className="w-full">
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Submitting Enquiry...
            </>
          ) : (
            <>
              <Send className="h-5 w-5" aria-hidden="true" />
              Request Free Counselling
            </>
          )}
        </Button>
      </div>

      <p className="text-xs text-muted">
        Your details are reviewed confidentially by our counselling team.
      </p>
    </form>
  );
}
