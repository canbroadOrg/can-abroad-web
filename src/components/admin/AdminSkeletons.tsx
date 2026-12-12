function Bone({ className }: { className: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-soft ${className}`} />;
}

export function AdminLayoutSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading CANBROAD CMS"
      className="min-h-dvh bg-surface lg:flex lg:h-dvh lg:overflow-hidden"
    >
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-deep p-5 lg:flex lg:h-full">
        <div className="flex justify-center border-b border-white/10 pb-4">
          <div className="h-11 w-24 animate-pulse rounded-lg bg-white/15" />
        </div>
        <div className="mt-6 flex-1 space-y-6">
          {[3, 5, 4].map((count, gIdx) => (
            <div key={gIdx} className="space-y-2">
              <div className="h-3 w-20 animate-pulse rounded bg-white/15" />
              {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="h-9 w-full animate-pulse rounded-xl bg-white/10" />
              ))}
            </div>
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden">
        <div className="h-16 border-b border-line bg-white lg:hidden" />
        <main className="min-w-0 flex-1 px-4 pb-4 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8">
          <div className="-mx-4 mb-6 flex flex-col justify-center gap-2 border-b border-line bg-surface px-4 py-4 sm:-mx-6 sm:px-6 sm:py-5 lg:-mx-8 lg:h-[124px] lg:px-8 lg:py-0">
            <Bone className="h-4 w-32" />
            <Bone className="h-8 w-64" />
            <Bone className="h-4 w-96 max-w-full" />
          </div>
          <AdminDashboardSkeleton />
        </main>
      </div>
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex items-start justify-between rounded-2xl border border-line bg-white p-5 shadow-xs"
          >
            <div className="space-y-2.5">
              <Bone className="h-3.5 w-24" />
              <Bone className="h-8 w-16" />
              <Bone className="h-3 w-32" />
            </div>
            <Bone className="h-11 w-11 shrink-0 rounded-xl" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <Bone className="h-6 w-48" />
            <Bone className="h-4 w-16" />
          </div>
          <div className="mt-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 border-b border-line/60 pb-3 last:border-b-0">
                <div className="space-y-1.5">
                  <Bone className="h-4 w-36" />
                  <Bone className="h-3 w-24" />
                </div>
                <Bone className="h-4 w-24" />
                <Bone className="h-6 w-16 rounded-full" />
                <Bone className="h-3.5 w-14" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <Bone className="h-6 w-44" />
            <Bone className="h-4 w-4" />
          </div>
          <div className="mt-4 space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-start justify-between gap-3 border-b border-line/60 pb-3 last:border-b-0">
                <div className="space-y-1.5">
                  <Bone className="h-4 w-20" />
                  <Bone className="h-4 w-44" />
                </div>
                <Bone className="h-3.5 w-14" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminListRowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading items" className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Bone className="h-14 w-20 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Bone className="h-5 w-48" />
                <Bone className="h-5 w-16 rounded-full" />
              </div>
              <Bone className="h-3.5 w-72 max-w-full" />
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Bone className="h-9 w-9 rounded-xl" />
            <Bone className="h-9 w-9 rounded-xl" />
            <Bone className="h-9 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading section" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <Bone className="h-10 w-64 max-w-full rounded-xl" />
          <Bone className="h-10 w-36 rounded-xl" />
        </div>
        <Bone className="h-10 w-36 rounded-xl" />
      </div>
      <AdminListRowsSkeleton rows={rows} />
    </div>
  );
}

export function AdminTableRowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-b border-line/60 last:border-b-0">
          <td className="px-4 py-4">
            <div className="space-y-1.5">
              <Bone className="h-4 w-36" />
              <Bone className="h-3 w-44" />
            </div>
          </td>
          <td className="px-4 py-4">
            <Bone className="h-4 w-28" />
          </td>
          <td className="px-4 py-4">
            <Bone className="h-4 w-24" />
          </td>
          <td className="px-4 py-4">
            <Bone className="h-6 w-20 rounded-full" />
          </td>
          <td className="px-4 py-4">
            <Bone className="h-4 w-24" />
          </td>
          <td className="px-4 py-4 text-right">
            <div className="inline-flex gap-2">
              <Bone className="h-8 w-20 rounded-xl" />
              <Bone className="h-8 w-8 rounded-xl" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}

export function AdminTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading table" className="space-y-5">
      <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-xs md:grid-cols-12">
        <Bone className="h-10 rounded-xl md:col-span-5" />
        <Bone className="h-10 rounded-xl md:col-span-3" />
        <Bone className="h-10 rounded-xl md:col-span-3" />
        <Bone className="h-10 rounded-xl md:col-span-1" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
        <div className="border-b border-line bg-surface px-4 py-3">
          <Bone className="h-4 w-full" />
        </div>
        <table className="w-full">
          <tbody>
            <AdminTableRowsSkeleton rows={rows} />
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminMediaGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading media assets"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
          <Bone className="aspect-[4/3] w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Bone className="h-4 w-40" />
            <Bone className="h-3 w-24" />
            <div className="flex justify-between border-t border-line pt-3">
              <Bone className="h-7 w-20 rounded-lg" />
              <div className="flex gap-1.5">
                <Bone className="h-7 w-7 rounded-lg" />
                <Bone className="h-7 w-7 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminMediaSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading media library" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-xs">
        <Bone className="h-4 w-64" />
        <div className="flex gap-2">
          <Bone className="h-8 w-28 rounded-xl" />
          <Bone className="h-8 w-36 rounded-xl" />
        </div>
      </div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-xs">
        <Bone className="h-36 w-full rounded-2xl" />
      </div>
      <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-3">
          <Bone className="h-10 flex-1 rounded-xl" />
          <Bone className="h-10 w-36 rounded-xl" />
          <Bone className="h-10 w-36 rounded-xl" />
        </div>
      </div>
      <AdminMediaGridSkeleton count={8} />
    </div>
  );
}

export function AdminSettingsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading settings" className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-white p-2 shadow-xs">
        {Array.from({ length: 5 }).map((_, i) => (
          <Bone key={i} className="h-10 w-32 rounded-xl" />
        ))}
      </div>
      <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
        <div className="mb-5 flex items-center justify-between border-b border-line pb-4">
          <div className="space-y-2">
            <Bone className="h-5 w-44" />
            <Bone className="h-3.5 w-72 max-w-full" />
          </div>
          <Bone className="h-10 w-32 rounded-xl" />
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Bone className="h-4 w-28" />
              <Bone className="h-11 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminDetailEditorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading guide editor" className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, cardIdx) => (
          <div key={cardIdx} className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-xs">
            <Bone className="h-6 w-48" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Bone className="h-3.5 w-24" />
                <Bone className="h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ))}
      </div>
      <AdminListRowsSkeleton rows={3} />
    </div>
  );
}

