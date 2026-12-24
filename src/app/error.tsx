"use client";

import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="cs2do-page-canvas relative z-10 flex min-h-[var(--cs2do-svh)] flex-col">
      <div className="cs2do-top-ribbon h-[3px] w-full" aria-hidden="true" />
      <div className="flex min-h-[calc(var(--cs2do-svh)-3px)] items-center justify-center px-4 py-12">
        <div className="cs2do-glass-subtle w-full max-w-md rounded-[6px] border border-hairline bg-surface p-8 text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-accent-hairline bg-accent-tint font-mono-tabular text-sm font-bold text-accent">
            !
          </div>
          <h1 className="font-serif-display mt-4 text-xl font-semibold text-ink">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            CS2DO ran into an unexpected error loading this view. Try refreshing
            or returning to the main board.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              Try again
            </button>
            <Link
              href="/"
              className="rounded-[4px] border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter maxWidthClass="max-w-md" />
    </main>
  );
}
