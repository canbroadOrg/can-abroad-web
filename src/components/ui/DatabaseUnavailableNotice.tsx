import { AlertTriangle, Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

interface DatabaseUnavailableNoticeProps {
  title?: string;
  message?: string;
  contactHref?: string;
}

/**
 * Controlled fallback UI displayed when the database is temporarily unavailable.
 * Never exposes SQL diagnostics or silently pretends static TS files are live database content.
 */
export function DatabaseUnavailableNotice({
  title = "Live Content Temporarily Unavailable",
  message = "We are reconnecting to our database right now. Please refresh in a moment or contact our counselling desk directly.",
  contactHref = "/contact",
}: DatabaseUnavailableNoticeProps) {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-red/10 text-brand-red">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 !text-2xl !font-medium text-navy-deep">{title}</h2>
      <p className="mt-2 text-base text-muted">{message}</p>
      <div className="mt-6 flex justify-center gap-3">
        <ButtonLink href={contactHref} variant="primary" size="md">
          <Phone className="h-4 w-4" aria-hidden="true" />
          Contact CANBROAD
        </ButtonLink>
      </div>
    </div>
  );
}
