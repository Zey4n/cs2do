"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  CalendarClock,
  Check,
  ChevronRight,
  ExternalLink,
  Info,
  Plus,
  RotateCcw,
} from "lucide-react";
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
  completedIds?: ReadonlySet<string>;
  onToggleComplete?: (deadline: PublicDeadline) => void;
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
    style: "bg-[#FFFFFF]/85 text-[#171B1F] border border-[#D6D1C6]",
  },
  activity: {
    label: "Deadline",
    style: "bg-[#FFFFFF]/85 text-[#171B1F] border border-[#D6D1C6]",
  },
  academic: {
    label: "UPM Calendar",
    style: "bg-[#FFFFFF]/90 text-[#0F5132] border border-[#B2D6C0]",
  },
  holiday: {
    label: "Holiday",
    style: "bg-[#FFFFFF]/90 text-[#0F5132] border border-[#B2D6C0]",
  },
  suspension: {
    label: "UPM Calendar",
    style: "bg-[#FFFFFF]/90 text-[#7B1113] border border-[#E0B7B8]",
  },
};

export function ListView({
  deadlines,
  courses,
  activeTrackTab,
  completedIds,
  onToggleComplete,
  onSelectDeadline,
  onOpenAddDeadline,
  referenceDate,
}: ListViewProps) {
  const [liveNow, setLiveNow] = useState<Date | undefined>(undefined);
  const [pastExpanded, setPastExpanded] = useState(false);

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
    () => groupDeadlinesByUrgency(deadlines, effectiveNow, completedIds),
    [deadlines, effectiveNow, completedIds]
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
      {grouped.map((group, groupIdx) => {
        const isPast = group.bucket === "Past";
        const isOpen = !isPast || pastExpanded;

        const sheet = (
          <div
            className={`overflow-hidden rounded-[6px] border border-[#E1DDD3] ${
              isPast ? "bg-[#F5F3EE]" : "bg-[#FFFFFF]"
            }`}
          >
            {groupIdx === 0 && !isPast && (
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
                  const isCompleted = Boolean(completedIds?.has(item.id));
                  const isExam = item.category === "exam";
                  const cat = CATEGORY_BADGE[item.category];
                  const courseBadgeClass = isPast
                    ? "border-[#D6D1C6] bg-[#EBE7DE] text-[#5A626A]"
                    : course
                    ? token.pillOnTint
                    : "border-[#B2D6C0] bg-[#FFFFFF] text-[#0F5132]";
                  const badgeStyle = isPast
                    ? isExam
                      ? "bg-[#6E747A] text-[#FFFFFF] border border-[#6E747A]"
                      : "bg-[#EAE6DC] text-[#5A626A] border border-[#D6D1C6]"
                    : cat.style;
                  const dateLabel = formatListRowDate(item);
                  const mobileDateLabel = formatMobileRowDate(item);
                  const timeLabel = formatListRowTime(item);
                  const requirementTitle = formatRequirementTitle(
                    item.title,
                    item.section_label
                  );
                  const isToday = group.bucket === "Today";
                  const countdown =
                    !isPast && (isToday || isExam)
                      ? formatRelativeCountdown(item, effectiveNow)
                      : null;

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

                  const leftAccent = isExam
                    ? "border-l-[#7B1113]"
                    : course
                    ? token.border
                    : "border-l-[#0F5132]";
                  const rowTint = course
                    ? token.rowBg
                    : "bg-[#E6F3EB] hover:bg-[#D8ECE0]";
                  const rowSurfaceClass = isPast
                    ? isExam
                      ? "border-l-[4px] border-l-[#A8A296] bg-[#EFECE4]/80 hover:bg-[#EAE6DC]"
                      : "border-l-[4px] border-l-[#D6D1C6] bg-[#F5F3EE] hover:bg-[#EFECE4]"
                    : `border-l-[4px] ${leftAccent} ${rowTint}`;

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
                      className={`group grid cursor-pointer grid-cols-1 gap-2 px-3.5 py-2.5 transition-colors md:grid-cols-[200px_124px_1fr_auto] md:items-center md:gap-4 md:px-4 md:py-3.5 ${rowSurfaceClass}`}
                    >
                      {/* Mobile Compact 2-Line Row */}
                      <div className="flex flex-col gap-1.5 md:hidden">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-baseline gap-1.5 truncate font-mono-tabular text-[12.5px]">
                            <span
                              className={`font-medium ${
                                isPast ? "text-[#6E747A]" : "text-[#171B1F]"
                              }`}
                            >
                              {mobileDateLabel}
                            </span>
                            {timeLabel && (
                              <span
                                className={
                                  isPast ? "text-[#6E747A]" : "text-[#5A626A]"
                                }
                              >
                                · {timeLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {isPast && isCompleted && (
                              <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-[#C8DFD1] bg-[#ECF6F0] px-1.5 py-0.5 text-[10.5px] font-medium leading-tight text-[#0F5132] whitespace-nowrap">
                                <Check className="h-2.5 w-2.5" />
                                <span>Done</span>
                              </span>
                            )}
                            <span
                              className={`inline-flex shrink-0 items-center rounded-[4px] px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap ${badgeStyle}`}
                            >
                              {cat.label}
                            </span>
                          </div>
                        </div>

                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`inline-flex shrink-0 items-center rounded-[4px] border px-1.5 py-0.5 font-mono-tabular text-[12px] font-semibold leading-tight whitespace-nowrap ${courseBadgeClass}`}
                          >
                            {course ? course.code : "UPM"}
                          </span>
                          <span
                            className={`min-w-0 flex-1 truncate text-[13.5px] font-medium transition-colors ${
                              isPast
                                ? "text-[#5A626A] line-through decoration-[#A8A296]/80"
                                : "text-[#171B1F] group-hover:text-[#7B1113]"
                            }`}
                          >
                            {requirementTitle}
                          </span>
                          {item.reference_url && (
                            <ExternalLink
                              className="h-3 w-3 shrink-0 text-[#5A626A]"
                              aria-label="Has reference link"
                            />
                          )}
                          {isPast && isCompleted && onToggleComplete && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleComplete(item);
                              }}
                              aria-label={`Mark ${item.title} as undone`}
                              className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-1.5 py-0.5 text-[11px] font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
                            >
                              <RotateCcw className="h-2.5 w-2.5" />
                              <span>Undo</span>
                            </button>
                          )}
                          {countdown && (
                            <span
                              className={`shrink-0 whitespace-nowrap font-mono-tabular text-[11px] ${
                                countdown.isImminent
                                  ? "font-semibold text-[#7B1113]"
                                  : "font-medium text-[#5A626A]"
                              }`}
                            >
                              {countdown.label}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Desktop 4-Column Timetable Row */}
                      <div className="hidden md:contents">
                        <div className="block">
                          <div
                            className={`font-mono-tabular text-[13.5px] font-medium ${
                              isPast ? "text-[#6E747A]" : "text-[#171B1F]"
                            }`}
                          >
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

                        <div className="block">
                          <span
                            className={`inline-flex items-center rounded-[4px] border px-2.5 py-0.5 font-mono-tabular text-[15px] font-semibold whitespace-nowrap ${courseBadgeClass}`}
                          >
                            {course ? course.code : "UPM"}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span
                              className={`text-[14.5px] font-medium transition-colors ${
                                isPast
                                  ? "text-[#5A626A] line-through decoration-[#A8A296]/80"
                                  : "text-[#171B1F] group-hover:text-[#7B1113]"
                              }`}
                            >
                              {requirementTitle}
                            </span>
                            {timeLabel && (
                              <span
                                className={`font-mono-tabular text-[13px] font-medium ${
                                  isPast ? "text-[#6E747A]" : "text-[#5A626A]"
                                }`}
                              >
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

                        <div className="flex items-center justify-end gap-2">
                          {isPast && isCompleted && (
                            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#C8DFD1] bg-[#ECF6F0] px-2 py-0.5 text-xs font-medium text-[#0F5132] whitespace-nowrap">
                              <Check className="h-3 w-3" />
                              <span>Done</span>
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${badgeStyle}`}
                          >
                            {cat.label}
                          </span>
                          {isPast && isCompleted && onToggleComplete && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleComplete(item);
                              }}
                              aria-label={`Mark ${item.title} as undone`}
                              className="inline-flex items-center gap-1 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2 py-0.5 text-xs font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>Undo</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectDeadline(item);
                            }}
                            aria-label={`Inspect ${item.title} details and entry history`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#5A626A] transition-colors hover:bg-[#FFFFFF]/70 hover:text-[#171B1F]"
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
        );

        return (
          <section key={group.bucket} className="space-y-2.5">
            {isPast ? (
              <button
                type="button"
                aria-expanded={pastExpanded}
                onClick={() => setPastExpanded((prev) => !prev)}
                className="group/past flex w-full items-center gap-2.5 rounded-[4px] py-1 text-left transition-colors"
              >
                <m.span
                  animate={{ rotate: pastExpanded ? 90 : 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex shrink-0 items-center justify-center text-[#5A626A] transition-colors group-hover/past:text-[#171B1F]"
                >
                  <ChevronRight className="h-4 w-4" />
                </m.span>
                <h2 className="font-serif-display shrink-0 text-[20px] font-semibold tracking-tight text-[#5A626A] transition-colors group-hover/past:text-[#171B1F]">
                  Past
                </h2>
                <div className="h-px flex-1 bg-[#E1DDD3]" aria-hidden="true" />
                <span className="shrink-0 font-mono-tabular text-xs text-[#5A626A]">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "item" : "items"}
                </span>
                <span className="shrink-0 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2 py-0.5 text-xs font-medium text-[#5A626A] transition-colors group-hover/past:bg-[#F3F0E8] group-hover/past:text-[#171B1F]">
                  {pastExpanded ? "Hide" : "Show"}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <h2 className="font-serif-display shrink-0 text-[20px] font-semibold tracking-tight text-[#171B1F]">
                  {group.bucket}
                </h2>
                <div className="h-px flex-1 bg-[#E1DDD3]" aria-hidden="true" />
                <span className="shrink-0 font-mono-tabular text-xs text-[#5A626A]">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "item" : "items"}
                </span>
              </div>
            )}

            {isPast ? (
              <AnimatePresence initial={false}>
                {isOpen && (
                  <m.div
                    key="past-panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    {sheet}
                  </m.div>
                )}
              </AnimatePresence>
            ) : (
              sheet
            )}
          </section>
        );
      })}
    </div>
  );
}
