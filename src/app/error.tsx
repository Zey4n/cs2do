"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4EDE1] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E2D9C8] bg-[#FAF5EB] p-8 text-center shadow-sm">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDF2F2] font-mono-tabular text-sm font-bold text-[#7B1113]">
          !
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#101828]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-[#475467]">
          CS2DO ran into an unexpected error loading this view. Try refreshing
          or returning to the main board.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-[#7B1113] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#610D0F]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[#D3C7B4] bg-[#F4EDE1] px-4 py-2.5 text-sm font-semibold text-[#101828] transition hover:bg-[#ECE4D5]"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
