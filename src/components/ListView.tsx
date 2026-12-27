"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  CalendarClock,
  Check,
  ChevronRight,
  ExternalLink,
  Plus,
  RotateCcw,
} from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  formatListRowDate,
  formatListRowTime,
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
  reopenedIds?: ReadonlySet<string>;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  onToggleComplete?: (deadline: PublicDeadline) => void;
  onSelectDeadline: (deadline: PublicDeadline) => void;
  onOpenAddDeadline: () => void;
  referenceDate?: Date;
  pastExpanded?: boolean;
  onPastExpandedChange?: (expanded: boolean) => void;
  scale?: "sm" | "md" | "lg";
}

const CATEGORY_BADGE: Record<DeadlineCategory, { label: string; style: string }> = {
  exam: {
    label: "Exam",
    style: "bg-accent text-on-accent border border-accent",
  },
  task: {
    label: "Deadline",
    style:
      "bg-[var(--cs2do-deadline-badge-bg)] text-ink border border-[var(--cs2do-deadline-badge-border)]",
  },
  activity: {
    label: "Deadline",
    style:
      "bg-[var(--cs2do-deadline-badge-bg)] text-ink border border-[var(--cs2do-deadline-badge-border)]",
  },
  academic: {
    label: "UPM Calendar",
    style:
      "bg-[var(--cs2do-upm-badge-bg)] text-forest border border-forest-hairline",
  },
  holiday: {
    label: "Holiday",
    style:
      "bg-[var(--cs2do-upm-badge-bg)] text-forest border border-forest-hairline",
  },
  suspension: {
    label: "UPM Calendar",
    style:
      "bg-[var(--cs2do-upm-badge-bg)] text-accent border border-accent-hairline",
  },
};

export function ListView({
  deadlines,
  courses,
  activeTrackTab,
  completedIds,
  reopenedIds,
  hasActiveFilters = false,
  onResetFilters,
  onToggleComplete,
  onSelectDeadline,
  onOpenAddDeadline,
  referenceDate,
  pastExpanded: controlledPastExpanded,
  onPastExpandedChange,
  scale = "md",
}: ListViewProps) {
  const rowPaddingClass =
    scale === "sm"
      ? "gap-1 px-3 py-1.5 md:gap-1 md:px-4 md:py-2"
      : scale === "lg"
      ? "gap-2 px-4 py-3.5 md:gap-2.5 md:px-6 md:py-4.5"
      : "gap-1.5 px-3.5 py-2.5 md:gap-2 md:px-5 md:py-3.5";
  const dateTextClass =
    scale === "sm"
      ? "text-[11.5px] md:text-[12px]"
      : scale === "lg"
      ? "text-[13.5px] md:text-[14.5px]"
      : "text-[12.5px] md:text-[13.5px]";
  const codeTextClass =
    scale === "sm"
      ? "text-[11.5px] md:text-[12.5px]"
      : scale === "lg"
      ? "text-[13.5px] md:text-[14.5px]"
      : "text-[12.5px] md:text-[13.5px]";
  const titleTextClass =
    scale === "sm"
      ? "text-[12.5px] md:text-[13px]"
      : scale === "lg"
      ? "text-[15px] md:text-[16px]"
      : "text-[13.5px] md:text-[14.5px]";
  const [liveNow, setLiveNow] = useState<Date | undefined>(undefined);
  const [localPastExpanded, setLocalPastExpanded] = useState(false);

  const pastExpanded = controlledPastExpanded ?? localPastExpanded;
  const togglePastExpanded = () => {
    const next = !pastExpanded;
    setLocalPastExpanded(next);
    onPastExpandedChange?.(next);
  };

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
    () =>
      groupDeadlinesByUrgency(
        deadlines,
        effectiveNow,
        completedIds,
        reopenedIds
      ),
    [deadlines, effectiveNow, completedIds, reopenedIds]
  );

  if (grouped.length === 0) {
    return (
      <m.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-[6px] border border-hairline bg-surface px-6 py-12 text-center"
      >
        <CalendarClock className="mx-auto h-8 w-8 text-ink-muted" />
        <h3 className="font-serif-display mt-3 text-lg font-semibold text-ink">
          No deadlines match these filters
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">
          {hasActiveFilters
            ? "Reset your active filters or add a new deadline for the block."
            : "Switch track filters or add a new deadline for the block."}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {hasActiveFilters && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset filters</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddDeadline}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-3.5 py-2 text-[13px] font-medium text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Add deadline</span>
          </button>
        </div>
      </m.div>
    );
  }

  return (
    <div className="space-y-7">
      {grouped.map((group) => {
        const isPast = group.bucket === "Past";
        const isOpen = !isPast || pastExpanded;

        const sheet = (
          <div
            className={`cs2do-glass-subtle overflow-hidden rounded-[6px] border border-hairline ${
              isPast ? "bg-past" : "bg-surface"
            }`}
          >
            <ul className="divide-y divide-hairline">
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
                  const showCategoryBadge =
                    item.category !== "task" && item.category !== "activity";
                  const cat = CATEGORY_BADGE[item.category];
                  const courseCodeClass = isPast
                    ? "text-ink-muted"
                    : course
                    ? token.codeText
                    : "text-forest";
                  const courseDividerClass = isPast
                    ? "bg-past-border"
                    : course
                    ? token.codeDivider
                    : "bg-forest/35";
                  const badgeStyle = isPast
                    ? isExam
                      ? "bg-[var(--cs2do-past-exam-badge-bg)] text-on-accent border border-[var(--cs2do-past-exam-badge-bg)]"
                      : "bg-[var(--cs2do-past-badge-bg)] text-ink-muted border border-past-border"
                    : cat.style;
                  const dateLabel = formatListRowDate(item);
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

                  const leftAccent = isExam
                    ? "border-l-accent"
                    : course
                    ? token.border
                    : "border-l-forest";
                  const rowTint = course
                    ? token.rowBg
                    : "bg-[var(--cs2do-upm-row-bg)] hover:bg-[var(--cs2do-upm-row-hover)]";
                  const rowSurfaceClass = isPast
                    ? isExam
                      ? "border-l-[4px] border-l-[var(--cs2do-past-exam-border)] bg-[var(--cs2do-past-exam-bg)] hover:bg-past-hover"
                      : "border-l-[4px] border-l-past-border bg-past hover:bg-past-hover"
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
                      className={`group flex cursor-pointer flex-col transition-colors ${rowPaddingClass} ${rowSurfaceClass}`}
                    >
                      {/* Line 1: Date · Time + Optional Badge */}
                      <div className="flex items-center justify-between gap-2 md:gap-4">
                        <div className={`flex min-w-0 items-baseline gap-1.5 truncate font-mono-tabular ${dateTextClass}`}>
                          <span
                            className={`font-medium ${
                              isPast ? "text-ink-muted" : "text-ink"
                            }`}
                          >
                            {dateLabel}
                          </span>
                          {timeLabel && (
                            <span className="text-ink-muted">
                              · {timeLabel}
                            </span>
                          )}
                        </div>
                        {((isPast && isCompleted) || showCategoryBadge) && (
                          <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
                            {isPast && isCompleted && (
                              <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-forest-hairline bg-forest-tint px-1.5 py-0.5 text-[10.5px] font-medium leading-tight text-forest whitespace-nowrap md:gap-1 md:px-2 md:text-xs">
                                <Check className="h-2.5 w-2.5 md:h-3 md:w-3" />
                                <span>Done</span>
                              </span>
                            )}
                            {showCategoryBadge && (
                              <span
                                className={`inline-flex shrink-0 items-center rounded-[4px] px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap md:px-2.5 md:text-xs ${badgeStyle}`}
                              >
                                {cat.label}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Line 2: Course Code + Requirement + Countdown/Undo */}
                      <div className="flex min-w-0 items-center justify-between gap-2 md:gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-2.5">
                          <span
                            className={`shrink-0 font-mono-tabular font-semibold leading-tight whitespace-nowrap md:min-w-[8ch] ${codeTextClass} ${courseCodeClass}`}
                          >
                            {course ? course.code : "UPM"}
                          </span>
                          <span
                            aria-hidden="true"
                            className={`h-3.5 w-px shrink-0 md:h-4 ${courseDividerClass}`}
                          />
                          <span
                            className={`min-w-0 truncate font-medium transition-colors ${titleTextClass} ${
                              isPast
                                ? "text-ink-muted line-through decoration-hairline-strong"
                                : "text-ink group-hover:text-accent"
                            }`}
                          >
                            {requirementTitle}
                          </span>
                          {item.group_label && (
                            <span className="hidden shrink-0 whitespace-nowrap text-xs text-ink-muted md:inline">
                              ({item.group_label})
                            </span>
                          )}
                          {metaTokens.map((tok, i) => (
                            <span
                              key={`${tok}-${i}`}
                              className="hidden shrink-0 whitespace-nowrap font-mono-tabular text-xs text-ink-muted md:inline"
                            >
                              · {tok}
                            </span>
                          ))}
                          {item.reference_url && (
                            <ExternalLink
                              className="h-3 w-3 shrink-0 text-ink-muted"
                              aria-label="Has reference link"
                            />
                          )}
                        </div>
                        {((isPast && isCompleted && onToggleComplete) ||
                          countdown) && (
                          <div className="flex shrink-0 items-center gap-2">
                            {isPast && isCompleted && onToggleComplete && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleComplete(item);
                                }}
                                aria-label={`Mark ${item.title} as undone`}
                                className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-hairline bg-surface-solid px-1.5 py-0.5 text-[11px] font-medium text-ink transition-colors hover:bg-hover md:px-2 md:text-xs"
                              >
                                <RotateCcw className="h-2.5 w-2.5 md:h-3 md:w-3" />
                                <span>Undo</span>
                              </button>
                            )}
                            {countdown && (
                              <span
                                className={`shrink-0 whitespace-nowrap font-mono-tabular text-[11px] md:text-xs ${
                                  countdown.isImminent
                                    ? "font-semibold text-clock"
                                    : "font-medium text-ink-muted"
                                }`}
                              >
                                {countdown.label}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </m.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>
        );

        return (
          <section key={group.bucket} className="space-y-2">
            {isPast ? (
              <button
                type="button"
                aria-expanded={pastExpanded}
                onClick={togglePastExpanded}
                className="group/past flex w-full cursor-pointer items-center gap-2 rounded-[4px] py-1 text-left transition-colors"
              >
                <m.span
                  animate={{ rotate: pastExpanded ? 90 : 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex shrink-0 items-center justify-center text-ink-muted transition-colors group-hover/past:text-ink"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </m.span>
                <h3 className="shrink-0 font-mono-tabular text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted transition-colors group-hover/past:text-ink">
                  Archive
                </h3>
                <div className="h-px flex-1 bg-hairline" aria-hidden="true" />
                <span className="shrink-0 font-mono-tabular text-[11px] text-ink-muted">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "item" : "items"}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2 pt-0.5">
                {group.bucket === "Today" && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  />
                )}
                <h3
                  className={`shrink-0 font-mono-tabular text-[11.5px] font-semibold uppercase tracking-[0.08em] ${
                    group.bucket === "Today" ? "text-ink/80" : "text-ink-muted"
                  }`}
                >
                  {group.bucket}
                </h3>
                <div
                  className="h-px flex-1 bg-hairline/70"
                  aria-hidden="true"
                />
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
