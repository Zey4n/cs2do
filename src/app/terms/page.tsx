import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Use",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F8F9FB] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F8F9FB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to CS2DO</span>
        </Link>

        <article className="space-y-5 rounded-xl border border-[#E4E7EC] bg-white p-6 sm:p-8">
          <header className="border-b border-[#E4E7EC] pb-4">
            <h1 className="text-xl font-bold text-[#101828]">Terms of Use</h1>
            <p className="mt-1 text-xs text-[#667085]">
              CS2DO · UP Manila BS Computer Science Block Tracker
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              1. Student-Run Academic Tool
            </h2>
            <p>
              CS2DO is a non-commercial, student-maintained shared calendar for
              UP Manila BS Computer Science students. Access to submit or edit
              deadlines is restricted to allowlisted block members.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              2. Accurate Submissions &amp; Moderation
            </h2>
            <p>
              Contributors agree to submit accurate academic deadlines, exams,
              and class schedules. Block Reps and Admins may approve, edit, or
              remove submissions, which adjusts contributor Prestige scores
              accordingly.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              3. Official Course Announcements Prevail
            </h2>
            <p>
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
