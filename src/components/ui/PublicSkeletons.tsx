function Pulse({ className }: { className: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-soft ${className}`} />;
}

export function PublicShellSkeleton({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line/60 bg-white/95 py-3">
        <div className="container flex items-center justify-between gap-4">
          <Pulse className="h-10 w-28" />
          <div className="hidden items-center gap-6 lg:flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <Pulse key={i} className="h-4 w-24" />
            ))}
          </div>
          <div className="hidden items-center gap-2.5 lg:flex">
            <Pulse className="h-9 w-28 rounded-lg" />
            <Pulse className="h-9 w-36 rounded-lg" />
          </div>
        </div>
      </header>
      <main id="main-content" className="flex-1">
        {children ?? <PublicPageSkeleton />}
      </main>
    </div>
  );
}

export function PublicPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading page content">
      <section className="bg-[linear-gradient(105deg,#202b78_0%,#303a96_100%)] pt-28 pb-14 text-white sm:pt-32 md:pb-20">
        <div className="container space-y-4">
          <div className="h-4 w-36 animate-pulse rounded-lg bg-white/15" />
          <div className="h-11 w-80 max-w-full animate-pulse rounded-xl bg-white/20" />
          <div className="h-5 w-[32rem] max-w-full animate-pulse rounded-lg bg-white/15" />
        </div>
      </section>

      <section className="section-pad bg-white">
        <div className="container space-y-10">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <Pulse className="mx-auto h-4 w-32" />
            <Pulse className="mx-auto h-9 w-80 max-w-full" />
            <Pulse className="mx-auto h-4 w-96 max-w-full" />
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"
              >
                <Pulse className="h-48 w-full rounded-none" />
                <div className="space-y-3 p-6">
                  <Pulse className="h-4 w-24" />
                  <Pulse className="h-6 w-3/4" />
                  <Pulse className="h-4 w-full" />
                  <Pulse className="h-4 w-5/6" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading details" className="bg-white">
      <section className="bg-[linear-gradient(105deg,#202b78_0%,#303a96_100%)] pt-28 pb-16 sm:pt-32 md:pb-24">
        <div className="container space-y-4">
          <div className="h-4 w-44 animate-pulse rounded-lg bg-white/15" />
          <div className="h-10 w-96 max-w-full animate-pulse rounded-xl bg-white/20" />
          <div className="h-5 w-72 max-w-full animate-pulse rounded-lg bg-white/15" />
        </div>
      </section>

      <section className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <Pulse className="aspect-[16/10] w-full rounded-3xl" />
              <div className="space-y-3">
                <Pulse className="h-7 w-3/4" />
                <Pulse className="h-4 w-full" />
                <Pulse className="h-4 w-full" />
                <Pulse className="h-4 w-5/6" />
              </div>
              <div className="space-y-3 pt-4">
                <Pulse className="h-6 w-1/2" />
                <Pulse className="h-4 w-full" />
                <Pulse className="h-4 w-11/12" />
              </div>
            </div>

            <aside className="space-y-6 lg:col-span-4">
              <div className="space-y-4 rounded-3xl border border-line bg-surface p-6">
                <Pulse className="h-36 w-full rounded-2xl" />
                <Pulse className="h-6 w-3/4" />
                <Pulse className="h-4 w-full" />
                <Pulse className="h-11 w-full rounded-xl" />
                <Pulse className="h-11 w-full rounded-xl" />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}

export function CourseExplorerSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading course guidance filters" className="mt-10 space-y-8">
      <div className="space-y-5 rounded-3xl border border-line bg-surface p-6 md:p-8">
        <Pulse className="h-6 w-60" />
        <div className="grid gap-6 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2.5">
              <Pulse className="h-3.5 w-24" />
              <div className="flex flex-wrap gap-2">
                <Pulse className="h-10 w-24 rounded-full" />
                <Pulse className="h-10 w-28 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-line bg-surface p-6 shadow-card">
            <div className="flex items-center gap-4 border-b border-line pb-4">
              <Pulse className="h-14 w-20 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Pulse className="h-5 w-32" />
                <Pulse className="h-3.5 w-40" />
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <Pulse className="h-4 w-28" />
              <Pulse className="h-4 w-full" />
              <Pulse className="h-4 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

