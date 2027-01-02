"use client";

import { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ListTodo, UserCog } from "lucide-react";
import { CourseBanner } from "@/components/CourseBanner";
import { CourseCodePill } from "@/components/CourseCodePill";
import { CS2DOLogo } from "@/components/CS2DOLogo";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import { MANILA_TZ } from "@/lib/filters";
import type { BoardLayout, Course } from "@/types/cs2do";

interface BoardPreviewProps {
  layout: BoardLayout;
  firstName: string;
  /** The student's subjects. Sample rows cycle through them. */
  courses: Course[];
}

const SAMPLE_ROWS = [
  { bucket: "Today", daysAhead: 0, time: "5PM", title: "LAB - Activity #2" },
  { bucket: "Tomorrow", daysAhead: 1, time: "11:59PM", title: "LAB - Activity #7" },
  { bucket: null, daysAhead: 1, time: "11:59PM", title: "Machine Problem #1" },
  {
    bucket: "Upcoming",
    daysAhead: 9,
    time: "10AM",
    title: "LEC - First Long Exam",
    isExam: true,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function formatManila(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    ...options,
  }).format(date);
}

/**
 * Miniature board for the setup window. It uses the same theme tokens as the
 * real board, so it recolors as soon as a theme is applied to the document.
 * Its height follows the window so it fits with the options without scrolling.
 */
export function BoardPreview({ layout, firstName, courses }: BoardPreviewProps) {
  const [now] = useState(() => new Date());

  return (
    <div
      role="img"
      aria-label={
        layout === "compact"
          ? "Preview of the Compact display: filters and To Do List only"
          : "Preview of the Default display: greeting, clock, subject summary, filters and To Do List"
      }
      className="pointer-events-none h-[clamp(8rem,calc(var(--cs2do-vh)*0.9-468px),15rem)] overflow-hidden rounded-[6px] border border-hairline-strong bg-canvas select-none sm:h-[clamp(8rem,calc(var(--cs2do-vh)*0.9-412px),15rem)] sm:[@media(max-height:800px)]:h-[clamp(5.5rem,calc(var(--cs2do-vh)*0.9-352px),15rem)]"
    >
      <div aria-hidden="true">
        <div className="h-[2px] bg-forest" />
        <div className="flex items-center justify-between bg-accent px-3 py-1.5">
          <span className="inline-flex h-4 items-center rounded-[3px] border border-[var(--cs2do-logo-badge-border)] bg-[var(--cs2do-logo-badge-bg)] px-1">
            <CS2DOLogo size="sm" className="h-[10px] w-auto" />
          </span>
          <span className="flex items-center gap-1.5">
            <span className="rounded-[2px] bg-white px-1.5 py-0.5 text-[7px] font-semibold leading-none text-accent">
              + Add deadline
            </span>
            <span className="h-3 w-3 rounded-full bg-white/80" />
          </span>
        </div>

        <div className="px-4 pt-2.5 sm:px-10">
          <AnimatePresence initial={false}>
            {layout === "default" && (
              <m.div
                key="extras"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="flex flex-col items-center gap-0.5 pb-2 font-serif-display">
                  <span className="max-w-full truncate text-[8px] font-medium text-forest">
                    Hello, {firstName}!
                  </span>
                  <span className="flex items-center gap-2 text-[11px] font-semibold text-ink">
                    <span>
                      {formatManila(now, { month: "long", day: "numeric" })}
                    </span>
                    <span className="h-2 w-px bg-hairline-strong" />
                    <span className="font-medium text-ink/80">
                      {formatManila(now, { weekday: "long" })}
                    </span>
                    <span className="h-2 w-px bg-hairline-strong" />
                    <span className="text-clock">
                      {formatManila(now, {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-serif-display text-[13px] font-semibold leading-tight text-ink">
                    My Subjects
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-[2px] border border-hairline bg-surface px-1 py-0.5 text-[6.5px] font-medium leading-none text-ink">
                    <UserCog className="h-2 w-2" />
                    Edit Profile &amp; Subjects
                  </span>
                </div>
                <div className="pb-2 font-mono-tabular text-[7px] text-ink-muted">
                  3 due this week · 1 upcoming exam · 4 total tasks left
                </div>
              </m.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-2 border-b border-hairline pb-1.5 text-[7.5px] font-medium leading-none text-ink-muted">
            <span className="rounded-[2px] bg-forest px-1.5 py-1 text-on-forest">
              Exams &amp; Deadlines
            </span>
            <span>Exams</span>
            <span>Deadlines</span>
          </div>

          <div className="flex items-center gap-1 pt-2 font-serif-display text-[10px] font-semibold leading-none text-ink">
            <ListTodo className="h-2.5 w-2.5 text-accent" />
            To Do List
          </div>

          {SAMPLE_ROWS.map((row, index) => {
            const course =
              courses.length > 0 ? courses[index % courses.length] : null;
            const token = COLOR_TOKEN_STYLES[course?.color_token ?? "slate"];
            const due = new Date(now.getTime() + row.daysAhead * DAY_MS);
            return (
              <div key={row.title}>
                {row.bucket && (
                  <div className="flex items-center gap-1.5 pt-1.5 pb-1 text-[6.5px] font-semibold uppercase leading-none tracking-wider text-ink-muted">
                    {row.bucket}
                    <span className="h-px flex-1 bg-hairline" />
                  </div>
                )}
                <div
                  className={`relative isolate flex flex-col gap-0.5 overflow-hidden border-l-2 px-2 py-1 ${token.border} ${token.rowBg}`}
                >
                  <div className="absolute inset-y-0 right-0 -z-10 w-44">
                    <CourseBanner course={course} />
                  </div>
                  <div className="flex items-center justify-between font-mono-tabular text-[7px] leading-tight text-ink-muted">
                    <span>
                      <span className="font-medium text-ink">
                        {formatManila(due, { month: "long", day: "numeric" })},{" "}
                        {formatManila(due, { weekday: "long" })}
                      </span>{" "}
                      · {row.time}
                    </span>
                    {row.isExam && (
                      <span className="rounded-[2px] bg-accent px-1 text-[6.5px] font-medium text-on-accent">
                        Exam
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[7.5px] font-medium leading-tight text-ink">
                    <CourseCodePill course={course} className="text-[7px]" />
                    {row.title}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
