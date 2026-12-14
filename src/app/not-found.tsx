import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4EDE1] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E2D9C8] bg-[#FAF5EB] p-8 text-center shadow-sm">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#7B1113] font-mono-tabular text-sm font-bold text-white">
          404
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#101828]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[#475467]">
          This CS2DO route doesn&apos;t exist or may have moved. Head back to
          the block deadline board to check upcoming tasks and schedules.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-[#7B1113] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#610D0F]"
          >
            Back to CS2DO Board
          </Link>
        </div>
      </div>
    </main>
  );
}
