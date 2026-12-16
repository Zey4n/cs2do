import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[var(--cs2do-vh)] flex-col bg-[#F8F6F1]">
      <div className="h-[3px] w-full bg-[#7B1113]" aria-hidden="true" />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] p-8 text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#7B1113] font-mono-tabular text-sm font-bold text-[#FFFFFF]">
            404
          </div>
          <h1 className="font-serif-display mt-4 text-xl font-semibold text-[#171B1F]">
            Page not found
          </h1>
          <p className="mt-2 text-sm text-[#5A626A]">
            This CS2DO route doesn&apos;t exist or may have moved. Head back to
            the block deadline board to check upcoming tasks and schedules.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-[4px] bg-[#7B1113] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#610D0F]"
            >
              Back to CS2DO Board
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
