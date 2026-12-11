import { Inbox } from "lucide-react";

interface EmptyStateNoticeProps {
  title: string;
  description: string;
}

/**
 * Explicit empty state when a database query succeeds with zero records.
 * Distinct from DatabaseUnavailableNotice (error state).
 */
export function EmptyStateNotice({ title, description }: EmptyStateNoticeProps) {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-surface p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy/10 text-navy">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 !text-xl !font-medium text-navy-deep">{title}</h3>
      <p className="mt-2 text-sm text-muted">{description}</p>
    </div>
  );
}
