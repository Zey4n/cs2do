export default function DashboardLoading() {
  return (
    <div className="cs2do-page-canvas relative z-10 flex min-h-[var(--cs2do-vh)] flex-col lg:h-[var(--cs2do-vh)] lg:overflow-hidden">
      {/* Header Skeleton */}
      <header className="cs2do-glass sticky top-0 z-30 shrink-0 border-b border-hairline bg-[var(--cs2do-header-bg)]">
        <div className="h-[3px] w-full bg-accent" aria-hidden="true" />
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="cs2do-skeleton h-8 w-8 rounded-[4px] border border-hairline" />
            <div className="cs2do-skeleton h-6 w-24 rounded-[4px]" />
          </div>
          <div className="flex items-center gap-2">
            <div className="cs2do-skeleton h-8 w-24 rounded-[4px]" />
            <div className="cs2do-skeleton h-8 w-8 rounded-full" />
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 lg:overflow-hidden">
        {/* Desktop Sidebar Skeleton */}
        <aside className="cs2do-glass hidden shrink-0 border-r border-hairline bg-rail p-4 lg:block lg:h-full lg:w-[264px]">
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="cs2do-skeleton h-9 w-full rounded-[4px]" />
              <div className="cs2do-skeleton h-9 w-full rounded-[4px]" />
              <div className="ml-3 space-y-1.5 border-l border-hairline-strong pl-2.5">
                <div className="cs2do-skeleton h-7 w-4/5 rounded-[4px]" />
                <div className="cs2do-skeleton h-7 w-4/5 rounded-[4px]" />
              </div>
            </div>
            <div className="space-y-2 border-t border-hairline pt-4">
              <div className="cs2do-skeleton h-4 w-20 rounded-[3px]" />
              <div className="cs2do-skeleton h-10 w-full rounded-[4px]" />
              <div className="cs2do-skeleton h-10 w-full rounded-[4px]" />
              <div className="cs2do-skeleton h-10 w-full rounded-[4px]" />
            </div>
          </div>
        </aside>

        {/* Main Content Skeleton */}
        <main className="cs2do-page-canvas min-w-0 flex-1 lg:h-full lg:overflow-y-auto">
          <div className="mx-auto max-w-5xl space-y-5 px-4 pt-5 pb-8 sm:px-8 sm:py-6">
            {/* Dateplate Skeleton */}
            <div className="cs2do-glass-subtle rounded-[6px] border border-hairline bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="cs2do-skeleton h-4 w-40 rounded-[3px]" />
              <div className="cs2do-skeleton mt-2 h-6 w-64 max-w-full rounded-[4px]" />
            </div>

            {/* Masthead & Toolbar Skeleton */}
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <div className="cs2do-skeleton h-7 w-40 rounded-[4px]" />
              <div className="cs2do-skeleton h-8 w-28 rounded-[4px]" />
            </div>

            {/* Deadline List Skeleton */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="cs2do-skeleton h-5 w-28 rounded-[3px]" />
                <div className="cs2do-skeleton h-4 w-16 rounded-[3px]" />
              </div>
              <div className="cs2do-glass-subtle divide-y divide-hairline overflow-hidden rounded-[6px] border border-hairline bg-surface">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-4 px-4 py-3.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="cs2do-skeleton h-6 w-20 shrink-0 rounded-[4px]" />
                      <div className="cs2do-skeleton h-5 w-52 max-w-full rounded-[4px]" />
                    </div>
                    <div className="cs2do-skeleton h-5 w-16 shrink-0 rounded-[4px]" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
