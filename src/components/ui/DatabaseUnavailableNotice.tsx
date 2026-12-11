import { AlertTriangle } from "lucide-react";
import { RetryButton } from "@/components/ui/RetryButton";

interface DatabaseUnavailableNoticeProps {
  title?: string;
  message?: string;
}

/**
 * Explicit error UI displayed when the database is unavailable.
 * Never exposes SQL diagnostics or substitutes hardcoded business content.
 */
export function DatabaseUnavailableNotice({
  title = "Website Content Temporarily Unavailable",
  message = "Website content is temporarily unavailable because we cannot connect to our database. Please try again later.",
}: DatabaseUnavailableNoticeProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-2xl rounded-3xl border border-line bg-surface p-8 text-center shadow-card"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-red/10 text-brand-red">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 !text-2xl !font-medium text-navy-deep">{title}</h2>
      <p className="mt-2 text-base text-muted">{message}</p>
      <div className="mt-6 flex justify-center gap-3">
        <RetryButton />
      </div>
    </div>
  );
}
