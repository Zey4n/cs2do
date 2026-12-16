"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[var(--cs2do-vh)] flex-col bg-[#F8F6F1]">
      <div className="h-[3px] w-full bg-[#7B1113]" aria-hidden="true" />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] p-8 text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-[#E8CDCC] bg-[#FDF1F1] font-mono-tabular text-sm font-bold text-[#7B1113]">
            !
          </div>
          <h1 className="font-serif-display mt-4 text-xl font-semibold text-[#171B1F]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-[#5A626A]">
            CS2DO ran into an unexpected error loading this view. Try refreshing
            or returning to the main board.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-[4px] bg-[#7B1113] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#610D0F]"
            >
              Try again
            </button>
            <Link
              href="/"
              className="rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
