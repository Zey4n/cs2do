"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGroup, m } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";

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
    <div className="cs2do-page-canvas relative z-10 min-h-[var(--cs2do-svh)]">
      <div className="cs2do-glass sticky top-0 z-30 border-b border-hairline bg-[var(--cs2do-header-bg)]">
        <div className="cs2do-top-ribbon h-[3px] w-full" aria-hidden="true" />
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to CS2DO</span>
          </Link>

          <LayoutGroup id="handbook-tabs">
            <nav
              aria-label="Handbook sections"
              className="cs2do-glass-subtle inline-flex items-center rounded-[4px] border border-hairline bg-rail p-0.5"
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
                        ? "text-ink"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="handbook-tab-pill"
                        className="pointer-events-none absolute inset-0 rounded-[2px] border border-hairline bg-surface"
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

      <main className="mx-auto min-h-[calc(var(--cs2do-svh)-3.75rem)] max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="cs2do-glass-subtle space-y-8 rounded-[6px] border border-hairline bg-surface p-6 sm:p-8">
          <header className="border-b border-hairline pb-4">
            <h1 className="font-serif-display text-2xl font-semibold text-ink">
              About, Privacy &amp; Terms
            </h1>
            <p className="mt-1 font-mono-tabular text-xs text-ink-muted">
              CS2DO · UP Manila BS Computer Science Calendar &amp; Deadlines
            </p>
          </header>

          {/* ABOUT */}
          <section id="about" className="scroll-mt-20 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="rounded-[4px] border border-hairline bg-rail px-2 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wide text-accent">
                About
              </span>
              <div className="h-px flex-1 bg-hairline" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">1. What CS2DO Is</h2>
              <p className="text-ink-muted">
                CS2DO is a shared exam and deadline calendar for UP Manila BS
                Computer Science students across{" "}
                <strong className="font-medium text-ink">
                  Health Informatics
                </strong>{" "}
                and{" "}
                <strong className="font-medium text-ink">
                  Statistical Computing
                </strong>
                .
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                2. Personalization &amp; Posting
              </h2>
              <p className="text-ink-muted">
                Anyone can browse upcoming deadlines without signing in.
                Allowlisted UP Mail (<code>@up.edu.ph</code>) members can
                personalize their greeting name, track, enrolled subjects, and
                lab sections, and submit deadlines (optionally anonymously).
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                3. Moderation &amp; Prestige
              </h2>
              <p className="text-ink-muted">
                Submissions from unverified contributors enter Moderator and Admin
                review to keep dates accurate. Approved posts earn Prestige,
                unlocking instant auto-publish at{" "}
                <strong className="font-medium text-ink">
                  30 Prestige
                </strong>
                .
              </p>
            </div>
          </section>

          {/* PRIVACY */}
          <section
            id="privacy"
            className="scroll-mt-20 space-y-4 border-t border-hairline pt-7"
          >
            <div className="flex items-center gap-2.5">
              <span className="rounded-[4px] border border-hairline bg-rail px-2 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wide text-forest">
                Privacy Policy
              </span>
              <div className="h-px flex-1 bg-hairline" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                1. Data Collected
              </h2>
              <p className="text-ink-muted">
                Browsing requires no login. When an allowlisted member signs in
                with Google, CS2DO stores your email address, display name, and
                profile photo link. It also stores:
              </p>
              <ul className="list-disc space-y-1 pl-5 text-ink-muted">
                <li>
                  your greeting name, track, theme, enrolled subjects, and lab
                  sections;
                </li>
                <li>
                  the deadlines you submit or edit, your Prestige, and your
                  role;
                </li>
                <li>
                  the items you mark as done, and when you last opened
                  notifications.
                </li>
              </ul>
              <p className="text-ink-muted">
                CS2DO also keeps the list of allowed UP Mail addresses and a log
                of moderation actions. Your browser keeps your sign-in cookie,
                your theme, any past items you move back to your list, and any
                rejected posts you dismiss.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">2. Who Can See It</h2>
              <p className="text-ink-muted">
                Your name and profile photo are public on deadlines you add, and
                your name is public on edits you make, unless you choose to do
                it anonymously. Moderators and Admins can see your profile,
                subjects, and submissions. The items you mark as done are not
                shown to other users, Moderators, or Admins in the app.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                3. Anonymous Submissions
              </h2>
              <p className="text-ink-muted">
                Toggling &ldquo;Post anonymously&rdquo; masks your name and
                avatar at the public database view level. Moderators and Admins
                can still view the submitter inside the private review queue to
                prevent spam or inaccurate dates.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                4. Storage &amp; Sharing
              </h2>
              <p className="text-ink-muted">
                CS2DO does not sell, rent, or share user data with advertisers or
                third-party trackers. Data is stored in Supabase (PostgreSQL
                with Row-Level Security) and hosted on Vercel.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                5. Account Removal &amp; Contact
              </h2>
              <p className="text-ink-muted">
                To request allowlist removal or profile deletion, email{" "}
                <a
                  href="mailto:irabagonzeyan@gmail.com"
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  irabagonzeyan@gmail.com
                </a>
                . Your data may be kept for up to 30 days so an accidental
                removal can be undone, and you can ask for it to be deleted
                sooner. Deadlines you posted may stay on the board without your
                name as the author, but your name can remain in an
                entry&rsquo;s edit history.
              </p>
            </div>
          </section>

          {/* TERMS */}
          <section
            id="terms"
            className="scroll-mt-20 space-y-4 border-t border-hairline pt-7"
          >
            <div className="flex items-center gap-2.5">
              <span className="rounded-[4px] border border-hairline bg-rail px-2 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wide text-ink">
                Terms of Use
              </span>
              <div className="h-px flex-1 bg-hairline" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                1. Student-Run Access
              </h2>
              <p className="text-ink-muted">
                CS2DO is a non-commercial, student-maintained academic tool.
                Posting and editing entries are restricted to allowlisted block
                members.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                2. Accuracy &amp; Moderation
              </h2>
              <p className="text-ink-muted">
                Contributors agree to submit accurate dates and class
                schedules. Moderators and Admins may edit, reject, or remove
                entries and adjust contributor Prestige accordingly.
              </p>
            </div>

            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="font-semibold text-ink">
                3. Official Sources Prevail
              </h2>
              <p className="text-ink-muted">
                Official syllabus dates and announcements from professors,
                UVLe/Canvas, and UP Manila administration always take precedence
                over entries on this board.
              </p>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter maxWidthClass="max-w-2xl" showLinks={false} />
    </div>
  );
}
