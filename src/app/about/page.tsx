import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
};

export default function AboutPage() {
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
              About CS2DO
            </h1>
            <p className="mt-1 font-mono-tabular text-xs text-[#5A626A]">
              BSCS | To-Dos · UP Manila BS Computer Science Block Tracker
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              1. What CS2DO Is
            </h2>
            <p className="text-[#5A626A]">
              CS2DO is a shared academic deadline and exam calendar built for UP
              Manila BS Computer Science students across both the{" "}
              <strong className="font-medium text-[#171B1F]">
                Statistical Computing
              </strong>{" "}
              and{" "}
              <strong className="font-medium text-[#171B1F]">
                Health Informatics
              </strong>{" "}
              tracks.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              2. Personalized &amp; Announcement-Ready
            </h2>
            <p className="text-[#5A626A]">
              Anyone in the block can browse upcoming deadlines without signing
              in. Allowlisted UP Mail (<code>@up.edu.ph</code>) members can
              personalize their greeting name, track, enrolled subjects, and lab
              sections, submit deadlines (optionally anonymously), and copy
              clean summaries for class group chats.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              3. Community Moderation &amp; Prestige
            </h2>
            <p className="text-[#5A626A]">
              New submissions from unverified contributors go through Moderator
              and Admin review to keep dates accurate. Approved contributions earn
              Prestige, unlocking trusted auto-publish at 30 Prestige.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              4. Official Sources First
            </h2>
            <p className="text-[#5A626A]">
              CS2DO is a student-maintained convenience tool. Official syllabus
              dates and announcements from professors, UVLe/Canvas, and UP
              Manila administration always take precedence.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
