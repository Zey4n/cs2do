import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Use",
};

export default function TermsPage() {
  return (
    <div className="min-h-[var(--cs2do-vh)] bg-[#F8F6F1]">
      <div className="h-[3px] w-full bg-[#7B1113]" aria-hidden="true" />
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to CS2DO</span>
        </Link>

        <article className="space-y-5 rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] p-6 sm:p-8">
          <header className="border-b border-[#E1DDD3] pb-4">
            <h1 className="font-serif-display text-2xl font-semibold text-[#171B1F]">
              Terms of Use
            </h1>
            <p className="mt-1 font-mono-tabular text-xs text-[#5A626A]">
              CS2DO · UP Manila BS Computer Science Block Tracker
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              1. Student-Run Academic Tool
            </h2>
            <p className="text-[#5A626A]">
              CS2DO is a non-commercial, student-maintained shared calendar for
              UP Manila BS Computer Science students. Access to submit or edit
              deadlines is restricted to allowlisted block members.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              2. Accurate Submissions &amp; Moderation
            </h2>
            <p className="text-[#5A626A]">
              Contributors agree to submit accurate academic deadlines, exams,
              and class schedules. Moderators and Admins may approve, edit, or
              remove submissions, which adjusts contributor Prestige scores
              accordingly.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              3. Official Course Announcements Prevail
            </h2>
            <p className="text-[#5A626A]">
              CS2DO is a collaborative convenience tool. Official announcements
              from professors, UVLe/Canvas, and UP Manila administration always
              take precedence over entries on this board.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
