"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGroup, m } from "motion/react";
import { ArrowLeft } from "lucide-react";

export type HandbookSectionId = "about" | "privacy" | "terms";

interface HandbookPageProps {
  initialSection?: HandbookSectionId;
}

const SECTIONS: Array<{ id: HandbookSectionId; label: string }> = [
  { id: "about", label: "About" },
  { id: "privacy", label: "Privacy" },
  { id: "terms", label: "Terms" },
];

export function HandbookPage({ initialSection = "about" }: HandbookPageProps) {
  const [activeSection, setActiveSection] =
    useState<HandbookSectionId>(initialSection);

  useEffect(() => {
    const hash = window.location.hash.replace("#", "") as HandbookSectionId;
    const targetId: HandbookSectionId =
      hash === "about" || hash === "privacy" || hash === "terms"
        ? hash
        : initialSection;

    setActiveSection(targetId);

    if (targetId !== "about") {
      const el = document.getElementById(targetId);
      if (el) {
        requestAnimationFrame(() => {
          el.scrollIntoView({ behavior: "auto", block: "start" });
        });
      }
    }
  }, [initialSection]);

  useEffect(() => {
    const sectionEls = SECTIONS.map((s) =>
      document.getElementById(s.id)
    ).filter((el): el is HTMLElement => el !== null);
    if (sectionEls.length === 0) return;

    const handleScroll = () => {
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight - scrollBottom < 32) {
        setActiveSection("terms");
        return;
      }

      let current: HandbookSectionId = "about";
      for (const el of sectionEls) {
        if (el.getBoundingClientRect().top <= 140) {
          current = el.id as HandbookSectionId;
        }
      }
      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const jumpToSection = (id: HandbookSectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    window.history.replaceState(null, "", `/about#${id}`);
  };

  return (
    <div className="min-h-[var(--cs2do-vh)] bg-[#F8F6F1]">
      <div className="sticky top-0 z-30 border-b border-[#E1DDD3] bg-[#F8F6F1]/95">
        <div className="h-[3px] w-full bg-[#7B1113]" aria-hidden="true" />
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to CS2DO</span>
          </Link>

          <LayoutGroup id="handbook-tabs">
            <nav
              aria-label="Handbook sections"
              className="inline-flex items-center rounded-[4px] border border-[#E1DDD3] bg-[#EFECE4] p-0.5"
            >
              {SECTIONS.map((sec) => {
                const active = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => jumpToSection(sec.id)}
                    className={`relative rounded-[2px] px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "text-[#171B1F]"
                        : "text-[#5A626A] hover:text-[#171B1F]"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="handbook-tab-pill"
                        className="pointer-events-none absolute inset-0 rounded-[2px] border border-[#E1DDD3] bg-[#FFFFFF]"
                        transition={{
                          type: "spring",
                          stiffness: 460,
                          damping: 36,
                        }}
                      />
                    )}
                    <span className="relative z-10">{sec.label}</span>
                  </button>
                );
              })}
            </nav>
          </LayoutGroup>
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="space-y-8 rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] p-6 sm:p-8">
          <header className="border-b border-[#E1DDD3] pb-4">
            <h1 className="font-serif-display text-2xl font-semibold text-[#171B1F]">
              About, Privacy &amp; Terms
            </h1>
            <p className="mt-1 font-mono-tabular text-xs text-[#5A626A]">
              CS2DO · UP Manila BS Computer Science Calendar &amp; Deadlines
            </p>
          </header>

          {/* ABOUT */}
          <section id="about" className="scroll-mt-20 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="rounded-[4px] border border-[#E1DDD3] bg-[#EFECE4] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wide text-[#7B1113]">
                About
              </span>
              <div className="h-px flex-1 bg-[#E1DDD3]" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">1. What CS2DO Is</h2>
              <p className="text-[#5A626A]">
                CS2DO is a shared exam and deadline calendar for UP Manila BS
                Computer Science students across{" "}
                <strong className="font-medium text-[#171B1F]">
                  Health Informatics
                </strong>{" "}
                and{" "}
                <strong className="font-medium text-[#171B1F]">
                  Statistical Computing
                </strong>
                .
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                2. Personalization &amp; Posting
              </h2>
              <p className="text-[#5A626A]">
                Anyone can browse upcoming deadlines without signing in.
                Allowlisted UP Mail (<code>@up.edu.ph</code>) members can
                personalize their greeting name, track, enrolled subjects, and
                lab sections, and submit deadlines (optionally anonymously).
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                3. Moderation &amp; Prestige
              </h2>
              <p className="text-[#5A626A]">
                Submissions from unverified contributors enter Moderator and Admin
                review to keep dates accurate. Approved posts earn Prestige,
                unlocking instant auto-publish at{" "}
                <strong className="font-medium text-[#171B1F]">
                  30 Prestige
                </strong>
                .
              </p>
            </div>
          </section>

          {/* PRIVACY */}
          <section
            id="privacy"
            className="scroll-mt-20 space-y-4 border-t border-[#E1DDD3] pt-7"
          >
            <div className="flex items-center gap-2.5">
              <span className="rounded-[4px] border border-[#E1DDD3] bg-[#EFECE4] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wide text-[#0F5132]">
                Privacy Policy
              </span>
              <div className="h-px flex-1 bg-[#E1DDD3]" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                1. Data Collected
              </h2>
              <p className="text-[#5A626A]">
                Browsing requires no login. When an allowlisted member signs in
                with Google, CS2DO stores only your Google OAuth basic profile:
                email address, display name, and avatar URL.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                2. Anonymous Submissions
              </h2>
              <p className="text-[#5A626A]">
                Toggling &ldquo;Post anonymously&rdquo; masks your name and
                avatar at the public database view level. Moderators and Admins
                can still view the submitter inside the private review queue to
                prevent spam or inaccurate dates.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                3. Storage &amp; Sharing
              </h2>
              <p className="text-[#5A626A]">
                CS2DO does not sell, rent, or share user data with advertisers or
                third-party trackers. Data is stored in Supabase (PostgreSQL
                with Row-Level Security) and hosted on Vercel.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                4. Account Removal &amp; Contact
              </h2>
              <p className="text-[#5A626A]">
                To request allowlist removal or profile deletion, email{" "}
                <a
                  href="mailto:irabagonzeyan@gmail.com"
                  className="font-medium text-[#7B1113] underline-offset-2 hover:underline"
                >
                  irabagonzeyan@gmail.com
                </a>
                .
              </p>
            </div>
          </section>

          {/* TERMS */}
          <section
            id="terms"
            className="scroll-mt-20 space-y-4 border-t border-[#E1DDD3] pt-7"
          >
            <div className="flex items-center gap-2.5">
              <span className="rounded-[4px] border border-[#E1DDD3] bg-[#EFECE4] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wide text-[#171B1F]">
                Terms of Use
              </span>
              <div className="h-px flex-1 bg-[#E1DDD3]" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                1. Student-Run Access
              </h2>
              <p className="text-[#5A626A]">
                CS2DO is a non-commercial, student-maintained academic tool.
                Posting and editing entries are restricted to allowlisted block
                members.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                2. Accuracy &amp; Moderation
              </h2>
              <p className="text-[#5A626A]">
                Contributors agree to submit accurate dates and class
                schedules. Moderators and Admins may edit, reject, or remove
                entries and adjust contributor Prestige accordingly.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-[#171B1F]">
                3. Official Sources Prevail
              </h2>
              <p className="text-[#5A626A]">
                Official syllabus dates and announcements from professors,
                UVLe/Canvas, and UP Manila administration always take precedence
                over entries on this board.
              </p>
            </div>
          </section>
        </article>
      </main>
    </div>
  );
}
