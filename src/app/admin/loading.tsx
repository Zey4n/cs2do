export default function AdminLoading() {
  return (
    <div className="cs2do-page-canvas relative z-10 min-h-[var(--cs2do-vh)]">
      <header className="cs2do-glass sticky top-0 z-30 border-b border-hairline bg-[var(--cs2do-header-bg)]">
        <div className="h-[3px] w-full bg-accent" aria-hidden="true" />
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="cs2do-skeleton h-8 w-28 rounded-[4px] border border-hairline" />
            <div className="cs2do-skeleton h-6 w-44 rounded-[4px]" />
          </div>
          <div className="cs2do-skeleton h-7 w-40 rounded-[4px] border border-hairline" />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex items-center gap-2 border-b border-hairline pb-2">
          <div className="cs2do-skeleton h-8 w-36 rounded-[4px]" />
          <div className="cs2do-skeleton h-8 w-32 rounded-[4px]" />
          <div className="cs2do-skeleton h-8 w-32 rounded-[4px]" />
        </div>

        <div className="cs2do-glass-subtle space-y-3 rounded-[6px] border border-hairline bg-surface p-4 sm:p-5">
          <div className="cs2do-skeleton h-6 w-48 rounded-[4px]" />
          <div className="divide-y divide-hairline rounded-[6px] border border-hairline">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="space-y-1.5">
                  <div className="cs2do-skeleton h-4 w-56 rounded-[3px]" />
                  <div className="cs2do-skeleton h-3.5 w-36 rounded-[3px]" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="cs2do-skeleton h-7 w-20 rounded-[4px]" />
                  <div className="cs2do-skeleton h-7 w-24 rounded-[4px]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
