"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Phone, Send } from "lucide-react";
import { contact } from "@/config/site";
import { destinations } from "@/data/destinations";
import { studyLevels } from "@/data/catalog";
import { whatsappLink } from "@/lib/contact";
import { submitEnquiry, validateEnquiry, type FieldErrors } from "@/lib/enquiry";
import { cn } from "@/lib/utils";
import type { EnquiryPayload, EnquiryResult } from "@/types";
import { Button } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/icons";

interface EnquiryFormProps {
  defaultDestination?: string;
  source?: string;
  className?: string;
}

const inputBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-body outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/20";

export function EnquiryForm({ defaultDestination = "", source = "website", className }: EnquiryFormProps) {
  const [values, setValues] = useState<EnquiryPayload>({
    name: "",
    email: "",
    phone: "",
    destination: defaultDestination,
    studyLevel: "",
    message: "",
    source,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FieldErrors, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<EnquiryResult | null>(null);

  const updateField = <K extends keyof EnquiryPayload>(key: K, val: EnquiryPayload[K]) => {
    const next = { ...values, [key]: val };
    setValues(next);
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
    const validation = validateEnquiry(values);
    setTouched({ name: true, email: true, phone: true });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const res = await submitEnquiry(values);
      setResult(res);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummary = whatsappLink(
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
            <h3 className="!text-2xl !font-medium text-navy-deep">Form Validated (Frontend Preview)</h3>
            <p className="text-body">{result.message}</p>
            <div className="rounded-xl border border-line bg-white p-4 text-sm text-body">
              <p className="font-medium text-navy-deep">Summary entered:</p>
              <ul className="mt-2 space-y-1 text-muted">
                <li>Name: {values.name}</li>
                <li>Email: {values.email}</li>
                <li>Phone: {values.phone}</li>
                {values.destination && <li>Destination: {values.destination}</li>}
                {values.studyLevel && <li>Study Level: {values.studyLevel}</li>}
              </ul>
            </div>
            <p className="text-sm text-muted">
              To reach a CANBROAD counsellor right now, send this enquiry directly via WhatsApp or call our hotline:
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={whatsappSummary}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm bg-whatsapp text-white hover:bg-whatsapp-dark"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Send via WhatsApp
              </a>
              <a href={contact.primary.tel} className="btn btn-sm btn-primary">
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call {contact.primary.display}
              </a>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setValues({
                    name: "",
                    email: "",
                    phone: "",
                    destination: defaultDestination,
                    studyLevel: "",
                    message: "",
                    source,
                  });
                  setTouched({});
                  setErrors({});
                }}
                className="btn btn-sm btn-outline"
              >
                Reset Form
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={cn("space-y-4", className)}>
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
            placeholder="+91 70125 35487"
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
            {destinations.map((d) => (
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
            {studyLevels.map((lvl) => (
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
          className={cn(inputBase, "resize-y border-line")}
        />
      </div>

      <div className="pt-2">
        <Button type="submit" variant="accent" size="md" disabled={submitting} className="w-full">
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Checking details...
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
        Frontend demonstration only: submissions are validated locally and are not saved or transmitted until the backend is connected.
      </p>
    </form>
  );
}
