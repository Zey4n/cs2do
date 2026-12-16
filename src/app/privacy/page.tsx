import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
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
              Privacy Policy
            </h1>
            <p className="mt-1 font-mono-tabular text-xs text-[#5A626A]">
              CS2DO · UP Manila BS Computer Science Block Tracker
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              1. Information We Collect
            </h2>
            <p className="text-[#5A626A]">
              Viewing the deadline board requires no login. When an allowlisted
              block member signs in with Google, CS2DO receives only your basic
              profile information provided by Google OAuth: your email address,
              display name, and profile avatar URL.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              2. How Your Data Is Used
            </h2>
            <p className="text-[#5A626A]">
              Your email is checked against the block allowlist managed by
              Moderators and Admins to restrict deadline posting to our block.
              Your account ID is linked to deadlines you submit so moderation
              and the Prestige reliability score work accurately.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              3. Anonymous Submissions
            </h2>
            <p className="text-[#5A626A]">
              When you toggle &ldquo;Post anonymously,&rdquo; your display name
              and avatar are masked at the database view level and never exposed
              to public visitors. Moderators and Admins can still view the
              submitter inside the private moderation queue to prevent spam or
              incorrect dates.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              4. Data Sharing &amp; Storage
            </h2>
            <p className="text-[#5A626A]">
              CS2DO does not sell, rent, or share user data with third-party
              advertisers or trackers. Data is stored securely using Supabase
              (PostgreSQL with Row-Level Security) and hosted on Vercel.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#171B1F]">
            <h2 className="font-semibold text-[#171B1F]">
              5. Account Deletion &amp; Contact
            </h2>
            <p className="text-[#5A626A]">
              To request removal from the allowlist or deletion of your account
              profile, contact the project lead at{" "}
              <a
                href="mailto:irabagonzeyan@gmail.com"
                className="font-medium text-[#7B1113] underline-offset-2 hover:underline"
              >
                irabagonzeyan@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
