import { DatabaseZap } from "lucide-react";
import Link from "next/link";
import { RetryButton } from "@/components/ui/RetryButton";

interface AdminDatabaseUnavailableProps {
  message?: string;
}

/**
 * Explicit error UI displayed in the Admin CMS when the database connection fails.
 */
export function AdminDatabaseUnavailable({
  message = "Unable to connect to the database. CMS data cannot be loaded. Please check the database connection and try again.",
}: AdminDatabaseUnavailableProps) {
  return (
    <div
      role="alert"
      className="mx-auto my-8 max-w-2xl rounded-2xl border border-brand-red/30 bg-white p-8 text-center shadow-card"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-red/10 text-brand-red">
        <DatabaseZap className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 !text-2xl !font-semibold text-navy-deep">Database Connection Error</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <RetryButton label="Retry Connection" />
        <Link
          href="/admin/login"
          className="inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-navy-deep hover:bg-soft"
        >
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
