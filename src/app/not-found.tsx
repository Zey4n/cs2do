import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <main className="cs2do-page-canvas relative z-10 flex min-h-[var(--cs2do-svh)] flex-col">
      <div className="cs2do-top-ribbon h-[3px] w-full" aria-hidden="true" />
      <div className="flex min-h-[calc(var(--cs2do-svh)-3px)] items-center justify-center px-4 py-12">
        <div className="cs2do-glass-subtle w-full max-w-md rounded-[6px] border border-hairline bg-surface p-8 text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[4px] bg-accent font-mono-tabular text-sm font-bold text-on-accent">
            404
          </div>
          <h1 className="font-serif-display mt-4 text-xl font-semibold text-ink">
            Page not found
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            This CS2DO route doesn&apos;t exist or may have moved. Head back to
            the block deadline board to check upcoming tasks and schedules.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              Back to CS2DO Board
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter maxWidthClass="max-w-md" />
    </main>
  );
}
