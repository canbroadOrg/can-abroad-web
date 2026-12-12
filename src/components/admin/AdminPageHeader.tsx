import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

interface Breadcrumb {
  label: string;
  href?: string;
}

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  crumbs?: Breadcrumb[];
  actions?: ReactNode;
}

export function AdminPageHeader({
  title,
  description,
  crumbs,
  actions,
}: AdminPageHeaderProps) {
  const resolvedCrumbs = crumbs && crumbs.length > 0 ? crumbs : [{ label: "Dashboard" }];

  return (
    <header className="sticky top-[65px] z-10 -mx-4 mb-6 flex w-[calc(100%+2rem)] flex-col justify-center gap-3 border-b border-line bg-surface px-4 py-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5 lg:top-0 lg:-mx-8 lg:h-[124px] lg:w-[calc(100%+4rem)] lg:px-8 lg:py-0">
      <div className="min-w-0 flex-1">
        <nav aria-label="Breadcrumb" className="mb-1.5 h-5 overflow-hidden">
          <ol className="flex items-center gap-1.5 whitespace-nowrap text-xs leading-5 text-muted">
            <li>
              <Link href="/admin" className="hover:text-navy">
                Admin
              </Link>
            </li>
            {resolvedCrumbs.map((c, idx) => (
              <li key={c.label} className="flex min-w-0 items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {c.href && idx < resolvedCrumbs.length - 1 ? (
                  <Link href={c.href} className="truncate hover:text-navy">
                    {c.label}
                  </Link>
                ) : (
                  <span className="truncate font-medium text-navy-deep">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1
          title={title}
          className="truncate !text-2xl !leading-tight !font-semibold text-navy-deep sm:!text-3xl"
        >
          {title}
        </h1>
        <p
          title={description || undefined}
          className="mt-1 min-h-5 truncate text-sm leading-5 text-muted"
        >
          {description ?? ""}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}
