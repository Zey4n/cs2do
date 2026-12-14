import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F4EDE1] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F4EDE1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to CS2DO</span>
        </Link>

        <article className="space-y-5 rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-6 sm:p-8">
          <header className="border-b border-[#E2D9C8] pb-4">
            <h1 className="text-xl font-bold text-[#101828]">Privacy Policy</h1>
            <p className="mt-1 text-xs text-[#667085]">
              CS2DO · UP Manila BS Computer Science Block Tracker
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              1. Information We Collect
            </h2>
            <p>
              Viewing the deadline board requires no login. When an allowlisted
              block member signs in with Google, CS2DO receives only your basic
              profile information provided by Google OAuth: your email address,
              display name, and profile avatar URL.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              2. How Your Data Is Used
            </h2>
            <p>
              Your email is checked against the block allowlist managed by Block
              Reps and Admins to restrict deadline posting to our block. Your
              account ID is linked to deadlines you submit so moderation and the
              Prestige reliability score work accurately.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              3. Anonymous Submissions
            </h2>
            <p>
              When you toggle &ldquo;Post anonymously,&rdquo; your display name
              and avatar are masked at the database view level and never exposed
              to public visitors. Block Reps and Admins can still view the
              submitter inside the private moderation queue to prevent spam or
              incorrect dates.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              4. Data Sharing &amp; Storage
            </h2>
            <p>
              CS2DO does not sell, rent, or share user data with third-party
              advertisers or trackers. Data is stored securely using Supabase
              (PostgreSQL with Row-Level Security) and hosted on Vercel.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#344054]">
            <h2 className="font-semibold text-[#101828]">
              5. Account Deletion &amp; Contact
            </h2>
            <p>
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
