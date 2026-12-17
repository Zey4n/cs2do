"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { CalendarClock, ExternalLink, Info, Plus } from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  formatListRowDate,
  formatListRowTime,
  formatMobileRowDate,
  formatRelativeCountdown,
  formatRequirementTitle,
  getTrackLabel,
  groupDeadlinesByUrgency,
} from "@/lib/filters";
import type { Course, DeadlineCategory, PublicDeadline, TrackTab } from "@/types/cs2do";

interface ListViewProps {
  deadlines: PublicDeadline[];
  courses: Course[];
  activeTrackTab: TrackTab;
  onSelectDeadline: (deadline: PublicDeadline) => void;
  onOpenAddDeadline: () => void;
  referenceDate?: Date;
}

const CATEGORY_BADGE: Record<DeadlineCategory, { label: string; style: string }> = {
  exam: {
    label: "Exam",
    style: "bg-[#7B1113] text-[#FFFFFF] border border-[#7B1113]",
  },
  task: {
    label: "Deadline",
    style: "bg-[#EFECE4] text-[#171B1F] border border-[#E1DDD3]",
  },
  activity: {
    label: "Deadline",
    style: "bg-[#EFECE4] text-[#171B1F] border border-[#E1DDD3]",
  },
  academic: {
    label: "UPM Calendar",
    style: "bg-[#ECF6F0] text-[#0F5132] border border-[#C8DFD1]",
  },
  holiday: {
    label: "Holiday",
    style: "bg-[#ECF6F0] text-[#0F5132] border border-[#C8DFD1]",
  },
  suspension: {
    label: "UPM Calendar",
    style: "bg-[#FDF1F1] text-[#7B1113] border border-[#E8CDCC]",
  },
};

export function ListView({
  deadlines,
  courses,
  activeTrackTab,
  onSelectDeadline,
  onOpenAddDeadline,
  referenceDate,
}: ListViewProps) {
  const [liveNow, setLiveNow] = useState<Date | undefined>(undefined);

  useEffect(() => {
    if (referenceDate) return;
    const intervalId = window.setInterval(() => {
      setLiveNow(new Date());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, [referenceDate]);

  const effectiveNow = referenceDate ?? liveNow;

  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const grouped = useMemo(
    () => groupDeadlinesByUrgency(deadlines, effectiveNow),
    [deadlines, effectiveNow]
  );

  if (grouped.length === 0) {
    return (
      <m.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] px-6 py-12 text-center"
      >
        <CalendarClock className="mx-auto h-8 w-8 text-[#5A626A]" />
        <h3 className="font-serif-display mt-3 text-lg font-semibold text-[#171B1F]">
          No deadlines match these filters
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[#5A626A]">
          Switch track filters or add a new deadline for the block.
        </p>
        <button
          type="button"
          onClick={onOpenAddDeadline}
          className="mt-4 inline-flex items-center gap-1.5 rounded-[4px] bg-[#7B1113] px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#610D0F]"
        >
          <Plus className="h-4 w-4" />
          <span>Add deadline</span>
        </button>
      </m.div>
    );
  }

  return (
    <div className="space-y-7">
      {grouped.map((group, groupIdx) => (
        <section key={group.bucket} className="space-y-2.5">
          {/* Urgency Section Header with Full-Width Hairline Rule */}
          <div className="flex items-center gap-3">
            <h2 className="font-serif-display shrink-0 text-[20px] font-semibold tracking-tight text-[#171B1F]">
              {group.bucket}
            </h2>
            <div className="h-px flex-1 bg-[#E1DDD3]" aria-hidden="true" />
            <span className="shrink-0 font-mono-tabular text-xs text-[#5A626A]">
              {group.items.length} {group.items.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="overflow-hidden rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF]">
            {groupIdx === 0 && (
              <div className="hidden border-b border-[#E1DDD3] bg-[#FAF8F4] px-4 py-2 text-xs font-medium text-[#5A626A] md:grid md:grid-cols-[200px_124px_1fr_auto] md:items-center md:gap-4">
                <span>Due (PHT)</span>
                <span>Course</span>
                <span>Requirement</span>
                <span className="pr-7 text-right">Type</span>
              </div>
            )}

            <ul className="divide-y divide-[#E1DDD3]">
              <AnimatePresence mode="popLayout" initial={false}>
                {group.items.map((item) => {
                  const course = item.course_id
                    ? courseById.get(item.course_id)
                    : null;
                  const token = course
                    ? COLOR_TOKEN_STYLES[course.color_token]
                    : COLOR_TOKEN_STYLES.slate;
                  const isExam = item.category === "exam";
                  const cat = CATEGORY_BADGE[item.category];
                  const courseBadgeClass =
                    isExam && course?.color_token === "maroon"
                      ? "border-[#7B1113]/35 bg-[#FFFFFF] text-[#7B1113]"
                      : token.badge;
                  const dateLabel = formatListRowDate(item);
                  const mobileDateLabel = formatMobileRowDate(item);
                  const timeLabel = formatListRowTime(item);
                  const requirementTitle = formatRequirementTitle(
                    item.title,
                    item.section_label
                  );
                  const countdown = formatRelativeCountdown(item, effectiveNow);

                  const metaTokens: string[] = [];
                  if (activeTrackTab === "all" && item.track !== "both") {
                    metaTokens.push(getTrackLabel(item.track));
                  }
                  if (item.date_precision === "approximate") {
                    metaTokens.push("Tentative");
                  }
                  if (item.is_anonymous) {
                    metaTokens.push("Anonymous");
                  }

                  return (
                    <m.li
                      layout="position"
                      key={item.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      onClick={() => onSelectDeadline(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectDeadline(item);
                        }
                      }}
                      className={`group grid cursor-pointer grid-cols-1 gap-2 px-3.5 py-2.5 transition-colors md:grid-cols-[200px_124px_1fr_auto] md:items-center md:gap-4 md:px-4 md:py-3.5 ${
                        isExam
                          ? "border-l-[4px] border-l-[#7B1113] bg-[#FCE4E4] hover:bg-[#F9D6D6]"
                          : "bg-[#FFFFFF] hover:bg-[#F3F0E8]"
                      }`}
                    >
                      {/* Mobile Compact 2-Line Row */}
                      <div className="flex flex-col gap-1.5 md:hidden">
                        {/* Line 1: Short Date & Time + Imminent Countdown + Classification Badge */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-baseline gap-1.5 truncate font-mono-tabular text-[12.5px]">
                            <span className="font-medium text-[#171B1F]">
                              {mobileDateLabel}
                            </span>
                            {timeLabel && (
                              <span className="text-[#5A626A]">
                                · {timeLabel}
                              </span>
                            )}
                            {countdown?.isImminent && (
                              <span className="font-semibold text-[#7B1113]">
                                {countdown.label}
                              </span>
                            )}
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center rounded-[4px] px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap ${cat.style}`}
                          >
                            {cat.label}
                          </span>
                        </div>

                        {/* Line 2: Tinted Course Pill + Requirement Title */}
                        <div className="flex min-w-0 items-center gap-2">
                          {course ? (
                            <span
                              className={`inline-flex shrink-0 items-center rounded-[4px] border px-1.5 py-0.5 font-mono-tabular text-[12px] font-semibold leading-tight whitespace-nowrap ${courseBadgeClass}`}
                            >
                              {course.code}
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center rounded-[4px] border border-[#C8DFD1] bg-[#ECF6F0] px-1.5 py-0.5 font-mono-tabular text-[12px] font-semibold leading-tight text-[#0F5132] whitespace-nowrap">
                              UPM
                            </span>
                          )}
                          <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[#171B1F] transition-colors group-hover:text-[#7B1113]">
                            {requirementTitle}
                          </span>
                          {item.reference_url && (
                            <ExternalLink
                              className="h-3 w-3 shrink-0 text-[#5A626A]"
                              aria-label="Has reference link"
                            />
                          )}
                        </div>
                      </div>

                      {/* Desktop 4-Column Timetable Row */}
                      <div className="hidden md:contents">
                        {/* Column 1: Due Date + Relative Countdown */}
                        <div className="block">
                          <div className="font-mono-tabular text-[13.5px] font-medium text-[#171B1F]">
                            {dateLabel}
                          </div>
                          {countdown && (
                            <div
                              className={`font-mono-tabular text-xs ${
                                countdown.isImminent
                                  ? "font-medium text-[#7B1113]"
                                  : "text-[#5A626A]"
                              }`}
                            >
                              {countdown.label}
                            </div>
                          )}
                        </div>

                        {/* Column 2: Course Stamp */}
                        <div className="block">
                          {course ? (
                            <span
                              className={`inline-flex items-center rounded-[4px] border px-2.5 py-0.5 font-mono-tabular text-[15px] font-semibold whitespace-nowrap ${courseBadgeClass}`}
                            >
                              {course.code}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-[4px] border border-[#C8DFD1] bg-[#ECF6F0] px-2.5 py-0.5 font-mono-tabular text-[15px] font-semibold text-[#0F5132] whitespace-nowrap">
                              UPM
                            </span>
                          )}
                        </div>

                        {/* Column 3: Requirement Title + Time + Inline Metadata */}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="text-[14.5px] font-medium text-[#171B1F] transition-colors group-hover:text-[#7B1113]">
                              {requirementTitle}
                            </span>
                            {timeLabel && (
                              <span className="font-mono-tabular text-[13px] font-medium text-[#5A626A]">
                                · {timeLabel}
                              </span>
                            )}
                            {item.group_label && (
                              <span className="text-xs text-[#5A626A]">
                                ({item.group_label})
                              </span>
                            )}
                            {metaTokens.map((tok, i) => (
                              <span
                                key={`${tok}-${i}`}
                                className="font-mono-tabular text-xs text-[#5A626A]"
                              >
                                · {tok}
                              </span>
                            ))}
                            {item.reference_url && (
                              <ExternalLink
                                className="inline h-3 w-3 shrink-0 self-center text-[#5A626A]"
                                aria-label="Has reference link"
                              />
                            )}
                          </div>
                        </div>

                        {/* Column 4: Desktop Type Badge & Info Icon */}
                        <div className="flex items-center justify-end gap-2">
                          <span
                            className={`inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cat.style}`}
                          >
                            {cat.label}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectDeadline(item);
                            }}
                            aria-label={`Inspect ${item.title} details and entry history`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#5A626A] transition-colors hover:bg-[#EFECE4] hover:text-[#171B1F]"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </m.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}
