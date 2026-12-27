"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Clock, RotateCcw } from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  formatDeadlineDateSummary,
  getManilaDateKey,
} from "@/lib/filters";
import type { Course, PublicDeadline } from "@/types/cs2do";

interface CalendarViewProps {
  deadlines: PublicDeadline[];
  courses: Course[];
  completedIds?: ReadonlySet<string>;
  semesterStartsAt?: string | null;
  onToggleComplete?: (deadline: PublicDeadline) => void;
  onSelectDeadline: (deadline: PublicDeadline) => void;
  initialMonthKey?: string;
  monthKey?: string;
  selectedDayKey?: string;
  onMonthKeyChange?: (monthKey: string) => void;
  onSelectedDayKeyChange?: (dayKey: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const CALENDAR_MONTH_LABEL_FMT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const CALENDAR_AGENDA_HEADING_FMT = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function getFirstWeekdayOfMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatMonthLabel(year: number, monthIndex: number): string {
  return CALENDAR_MONTH_LABEL_FMT.format(new Date(Date.UTC(year, monthIndex, 1)));
}

function formatAgendaDateHeading(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return dayKey;
  return CALENDAR_AGENDA_HEADING_FMT.format(new Date(Date.UTC(y, m - 1, d)));
}

export function CalendarView({
  deadlines,
  courses,
  completedIds,
  semesterStartsAt,
  onToggleComplete,
  onSelectDeadline,
  initialMonthKey,
  monthKey: controlledMonthKey,
  selectedDayKey: controlledSelectedDayKey,
  onMonthKeyChange,
  onSelectedDayKeyChange,
}: CalendarViewProps) {
  const todayKey = getManilaDateKey(new Date());
  const semStartKey = semesterStartsAt
    ? getManilaDateKey(semesterStartsAt)
    : "2027-01-18";
  const defaultMonth = initialMonthKey ?? todayKey.slice(0, 7);

  const [localMonthKey, setLocalMonthKey] = useState(defaultMonth);
  const [localSelectedDayKey, setLocalSelectedDayKey] = useState<string>(
    initialMonthKey ? `${initialMonthKey}-01` : todayKey
  );

  const monthKey = controlledMonthKey ?? localMonthKey;
  const selectedDayKey = controlledSelectedDayKey ?? localSelectedDayKey;

  const setMonthKey = (nextKey: string) => {
    setLocalMonthKey(nextKey);
    onMonthKeyChange?.(nextKey);
  };

  const setSelectedDayKey = (nextDayKey: string) => {
    setLocalSelectedDayKey(nextDayKey);
    onSelectedDayKeyChange?.(nextDayKey);
  };

  const [year, monthOneBased] = monthKey.split("-").map(Number);
  const monthIndex = monthOneBased - 1;

  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const tbaDeadlines = useMemo(
    () => deadlines.filter((d) => d.date_precision === "tba" || !d.start_at),
    [deadlines]
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, PublicDeadline[]>();
    const daysInMonth = getDaysInMonth(year, monthIndex);
    const monthStartKey = `${year}-${pad2(monthOneBased)}-01`;
    const monthEndKey = `${year}-${pad2(monthOneBased)}-${pad2(daysInMonth)}`;

    for (const d of deadlines) {
      if (d.date_precision === "tba" || !d.start_at) continue;
      const startKey = getManilaDateKey(d.start_at);
      const endKey = d.end_at ? getManilaDateKey(d.end_at) : startKey;

      if (endKey < monthStartKey || startKey > monthEndKey) continue;

      const clampedStart = startKey < monthStartKey ? monthStartKey : startKey;
      const clampedEnd = endKey > monthEndKey ? monthEndKey : endKey;

      const startDay = Number(clampedStart.slice(8, 10));
      const endDay = Number(clampedEnd.slice(8, 10));

      for (let day = startDay; day <= endDay; day++) {
        const key = `${year}-${pad2(monthOneBased)}-${pad2(day)}`;
        const bucket = map.get(key) ?? [];
        bucket.push(d);
        map.set(key, bucket);
      }
    }

    return map;
  }, [deadlines, year, monthIndex, monthOneBased]);

  const daysInMonth = getDaysInMonth(year, monthIndex);
  const leadingBlanks = getFirstWeekdayOfMonth(year, monthIndex);

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(year, monthIndex + delta, 1));
    const nextKey = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
    setMonthKey(nextKey);
    setSelectedDayKey(`${nextKey}-01`);
  };

  const selectedDayEvents = eventsByDay.get(selectedDayKey) ?? [];

  return (
    <div className="space-y-5">
      <div className="cs2do-glass-subtle overflow-hidden rounded-[6px] border border-hairline bg-surface">
        {/* Calendar Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3.5">
          <h2 className="font-serif-display text-[22px] font-semibold tracking-tight text-ink">
            {formatMonthLabel(year, monthIndex)}
          </h2>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMonthKey(semStartKey.slice(0, 7));
                setSelectedDayKey(semStartKey);
              }}
              className="rounded-[4px] border border-hairline bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.97]"
            >
              Start of Sem
            </button>
            <button
              type="button"
              onClick={() => {
                const tk = getManilaDateKey(new Date());
                setMonthKey(tk.slice(0, 7));
                setSelectedDayKey(tk);
              }}
              className="rounded-[4px] border border-hairline bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.97]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="rounded-[4px] border border-hairline bg-surface p-1.5 text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="rounded-[4px] border border-hairline bg-surface p-1.5 text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday Row */}
        <div className="grid grid-cols-7 border-b border-hairline bg-rail">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-2 py-2 text-center font-mono-tabular text-xs font-medium text-ink-muted"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Month Grid */}
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={monthKey}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-7 divide-x divide-y divide-hairline"
          >
            {Array.from({ length: leadingBlanks }).map((_, idx) => (
              <div
                key={`blank-${idx}`}
                className="min-h-[58px] bg-subtle sm:min-h-[106px]"
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dayKey = `${year}-${pad2(monthOneBased)}-${pad2(dayNum)}`;
              const dayEvents = eventsByDay.get(dayKey) ?? [];
              const hasExam = dayEvents.some((ev) => ev.category === "exam");
              const isSelected = selectedDayKey === dayKey;
              const isToday = todayKey === dayKey;
              const isPastDay = dayKey < todayKey;

              const cellSurfaceClass = isPastDay
                ? isSelected
                  ? "bg-rail ring-1 ring-inset ring-ink/20"
                  : "bg-subtle/75 hover:bg-hover"
                : hasExam
                ? isSelected
                  ? "bg-[var(--cs2do-exam-cell-selected)] ring-1 ring-inset ring-accent/35"
                  : "bg-[var(--cs2do-exam-cell)] hover:bg-[var(--cs2do-exam-cell-hover)]"
                : isSelected
                ? "bg-canvas ring-1 ring-inset ring-ink/20"
                : "bg-surface hover:bg-hover";

              return (
                <div
                  key={dayKey}
                  onClick={() => setSelectedDayKey(dayKey)}
                  className={`min-h-[58px] cursor-pointer p-1.5 transition-colors sm:min-h-[106px] sm:p-2 ${cellSurfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDayKey(dayKey);
                        }}
                        aria-label={`Select ${dayKey}`}
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono-tabular text-xs font-medium transition-colors ${
                          isToday
                            ? "bg-accent text-on-accent"
                            : isSelected
                            ? "bg-ink text-on-ink"
                            : isPastDay
                            ? "text-ink-muted"
                            : "text-ink"
                        }`}
                      >
                        {dayNum}
                      </button>
                      {isToday && (
                        <span className="hidden rounded-[3px] border border-accent-hairline bg-accent-tint px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold leading-none text-accent sm:inline-block">
                          Today
                        </span>
                      )}
                    </div>
                    {dayEvents.length > 0 && (
                      <span
                        className={`font-mono-tabular text-[10px] font-semibold sm:hidden ${
                          isPastDay ? "text-ink-muted" : "text-accent"
                        }`}
                      >
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  {/* Desktop Event Pills */}
                  <div className="mt-1.5 hidden space-y-1 sm:block">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const course = ev.course_id
                        ? courseById.get(ev.course_id)
                        : null;
                      const token = course
                        ? COLOR_TOKEN_STYLES[course.color_token]
                        : COLOR_TOKEN_STYLES.slate;
                      const isExam = ev.category === "exam";
                      const isUpmCalOrHoliday =
                        ev.category === "academic" ||
                        ev.category === "holiday" ||
                        ev.category === "suspension";

                      const evEndKey = ev.end_at
                        ? getManilaDateKey(ev.end_at)
                        : ev.start_at
                        ? getManilaDateKey(ev.start_at)
                        : dayKey;
                      const isCompleted = Boolean(completedIds?.has(ev.id));
                      const isPastEvent = evEndKey < todayKey || isCompleted;

                      const pillClass = isPastEvent
                        ? isExam
                          ? "border-past-border bg-[var(--cs2do-past-badge-bg)] text-ink-muted line-through decoration-hairline-strong"
                          : "border-past-border bg-past-pill text-ink-muted line-through decoration-hairline-strong"
                        : isExam
                        ? "border-accent bg-accent text-on-accent"
                        : isUpmCalOrHoliday
                        ? "border-forest-hairline bg-forest-tint text-forest"
                        : token.badge;

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectDeadline(ev);
                          }}
                          className={`block w-full truncate rounded-[3px] border px-1.5 py-0.5 text-left font-mono-tabular text-[11px] font-medium transition-opacity hover:opacity-85 ${pillClass}`}
                        >
                          {isCompleted ? "✓ " : ""}
                          {course ? `${course.code} · ` : "UPM · "}
                          {ev.title}
                        </button>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <span className="block px-1 font-mono-tabular text-[11px] font-medium text-ink-muted">
                        +{dayEvents.length - 3} more
                      </span>
                    )}
                  </div>

                  {/* Mobile Dots */}
                  {dayEvents.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap justify-center gap-1 sm:hidden">
                      {dayEvents.slice(0, 4).map((ev) => {
                        const course = ev.course_id
                          ? courseById.get(ev.course_id)
                          : null;
                        const token = course
                          ? COLOR_TOKEN_STYLES[course.color_token]
                          : COLOR_TOKEN_STYLES.slate;
                        const evEndKey = ev.end_at
                          ? getManilaDateKey(ev.end_at)
                          : ev.start_at
                          ? getManilaDateKey(ev.start_at)
                          : dayKey;
                        const isPastEvent =
                          evEndKey < todayKey || Boolean(completedIds?.has(ev.id));
                        const dotClass = isPastEvent
                          ? "bg-hairline-strong"
                          : ev.category === "exam"
                          ? "bg-accent"
                          : ev.category === "academic" ||
                            ev.category === "holiday"
                          ? "bg-forest"
                          : token.dot;
                        return (
                          <span
                            key={ev.id}
                            className={`h-1.5 w-1.5 rounded-full ${dotClass}`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </m.div>
        </AnimatePresence>

        {/* Selected Day Agenda */}
        <div className="border-t border-hairline bg-subtle px-4 py-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-[13.5px] font-semibold text-ink">
                Agenda — {formatAgendaDateHeading(selectedDayKey)}
              </h3>
              {selectedDayKey === todayKey ? (
                <span className="rounded-[3px] border border-accent-hairline bg-accent-tint px-1.5 py-0.5 font-mono-tabular text-[10.5px] font-semibold leading-none text-accent">
                  Today
                </span>
              ) : selectedDayKey < todayKey ? (
                <span className="rounded-[3px] border border-past-border bg-past-pill px-1.5 py-0.5 font-mono-tabular text-[10.5px] font-medium leading-none text-ink-muted">
                  Past
                </span>
              ) : null}
            </div>
            <span className="font-mono-tabular text-xs text-ink-muted">
              {selectedDayEvents.length}{" "}
              {selectedDayEvents.length === 1 ? "item" : "items"}
            </span>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="mt-1 text-xs text-ink-muted">
              No deadlines scheduled on this date.
            </p>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              {selectedDayEvents.map((ev) => {
                const course = ev.course_id
                  ? courseById.get(ev.course_id)
                  : null;
                const token = course
                  ? COLOR_TOKEN_STYLES[course.color_token]
                  : COLOR_TOKEN_STYLES.slate;
                const isExam = ev.category === "exam";
                const evEndKey = ev.end_at
                  ? getManilaDateKey(ev.end_at)
                  : ev.start_at
                  ? getManilaDateKey(ev.start_at)
                  : selectedDayKey;
                const isCompleted = Boolean(completedIds?.has(ev.id));
                const isPastEvent = evEndKey < todayKey || isCompleted;
                const courseCodeClass = isPastEvent
                  ? "text-ink-muted"
                  : course
                  ? token.codeText
                  : "text-forest";
                const courseDividerClass = isPastEvent
                  ? "bg-past-border"
                  : course
                  ? token.codeDivider
                  : "bg-forest/35";
                const leftAccent = isPastEvent
                  ? isExam
                    ? "border-l-[var(--cs2do-past-exam-border)]"
                    : "border-l-past-border"
                  : isExam
                  ? "border-l-accent"
                  : course
                  ? token.border
                  : "border-l-forest";
                const rowTint = isPastEvent
                  ? isExam
                    ? "bg-[var(--cs2do-past-exam-bg)] hover:bg-past-hover"
                    : "bg-past hover:bg-past-hover"
                  : course
                  ? token.rowBg
                  : "bg-[var(--cs2do-upm-row-bg)] hover:bg-[var(--cs2do-upm-row-hover)]";
                return (
                  <div
                    key={ev.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectDeadline(ev)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectDeadline(ev);
                      }
                    }}
                    className={`flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[4px] border border-hairline border-l-[4px] px-3 py-2 text-left transition-colors ${leftAccent} ${rowTint}`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`shrink-0 font-mono-tabular text-xs font-semibold leading-tight whitespace-nowrap sm:min-w-[8ch] ${courseCodeClass}`}
                      >
                        {course ? course.code : "UPM"}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-3.5 w-px shrink-0 ${courseDividerClass}`}
                      />
                      <span
                        className={`truncate text-[13.5px] font-medium ${
                          isPastEvent
                            ? "text-ink-muted line-through decoration-hairline-strong"
                            : "text-ink"
                        }`}
                      >
                        {ev.title}
                      </span>
                      {ev.section_label && (
                        <span className="font-mono-tabular text-xs text-ink-muted">
                          · {ev.section_label.toUpperCase()}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {isCompleted && (
                        <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-forest-hairline bg-forest-tint px-1.5 py-0.5 text-[10.5px] font-medium text-forest">
                          <Check className="h-2.5 w-2.5" />
                          <span>Done</span>
                        </span>
                      )}
                      {isExam && (
                        <span
                          className={`rounded-[4px] px-1.5 py-0.5 text-[10.5px] font-medium ${
                            isPastEvent
                              ? "bg-[var(--cs2do-past-exam-badge-bg)] text-on-accent"
                              : "bg-accent text-on-accent"
                          }`}
                        >
                          Exam
                        </span>
                      )}
                      <span className="font-mono-tabular text-xs text-ink-muted">
                        {formatDeadlineDateSummary(ev)}
                      </span>
                      {isCompleted && onToggleComplete && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleComplete(ev);
                          }}
                          aria-label={`Mark ${ev.title} as undone`}
                          className="inline-flex items-center gap-1 rounded-[4px] border border-hairline bg-surface-solid px-1.5 py-0.5 text-[11px] font-medium text-ink transition-colors hover:bg-hover"
                        >
                          <RotateCcw className="h-2.5 w-2.5" />
                          <span>Undo</span>
                        </button>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Date TBA Ledger Tray */}
      {tbaDeadlines.length > 0 && (
        <div className="cs2do-glass-subtle rounded-[6px] border border-hairline bg-surface p-4">
          <div className="flex items-center justify-between border-b border-hairline pb-2.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" />
              <h3 className="font-serif-display text-lg font-semibold text-ink">
                Date TBA
              </h3>
            </div>
            <span className="font-mono-tabular text-xs text-ink-muted">
              {tbaDeadlines.length} {tbaDeadlines.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="mt-3 space-y-1.5">
            {tbaDeadlines.map((ev) => {
              const course = ev.course_id
                ? courseById.get(ev.course_id)
                : null;
              const token = course
                ? COLOR_TOKEN_STYLES[course.color_token]
                : COLOR_TOKEN_STYLES.slate;
              const isExam = ev.category === "exam";
              const isCompleted = Boolean(completedIds?.has(ev.id));
              const courseCodeClass = isCompleted
                ? "text-ink-muted"
                : course
                ? token.codeText
                : "text-forest";
              const courseDividerClass = isCompleted
                ? "bg-past-border"
                : course
                ? token.codeDivider
                : "bg-forest/35";
              const leftAccent = isCompleted
                ? isExam
                  ? "border-l-[var(--cs2do-past-exam-border)]"
                  : "border-l-past-border"
                : isExam
                ? "border-l-accent"
                : course
                ? token.border
                : "border-l-forest";
              const rowTint = isCompleted
                ? isExam
                  ? "bg-[var(--cs2do-past-exam-bg)] hover:bg-past-hover"
                  : "bg-past hover:bg-past-hover"
                : course
                ? token.rowBg
                : "bg-[var(--cs2do-upm-row-bg)] hover:bg-[var(--cs2do-upm-row-hover)]";
              return (
                <div
                  key={ev.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectDeadline(ev)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectDeadline(ev);
                    }
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[4px] border border-hairline border-l-[4px] px-3 py-2 text-left transition-colors ${leftAccent} ${rowTint}`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`shrink-0 font-mono-tabular text-xs font-semibold leading-tight whitespace-nowrap sm:min-w-[8ch] ${courseCodeClass}`}
                    >
                      {course ? course.code : "UPM"}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-3.5 w-px shrink-0 ${courseDividerClass}`}
                    />
                    <span
                      className={`truncate text-[13.5px] font-medium ${
                        isCompleted
                          ? "text-ink-muted line-through decoration-hairline-strong"
                          : "text-ink"
                      }`}
                    >
                      {ev.title}
                    </span>
                    {ev.section_label && (
                      <span className="hidden font-mono-tabular text-xs text-ink-muted sm:inline">
                        · {ev.section_label.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="flex shrink-0 items-center gap-2">
                    {isCompleted && (
                      <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-forest-hairline bg-forest-tint px-1.5 py-0.5 text-[10.5px] font-medium text-forest">
                        <Check className="h-2.5 w-2.5" />
                        <span>Done</span>
                      </span>
                    )}
                    {isExam && (
                      <span
                        className={`rounded-[4px] px-1.5 py-0.5 text-[10.5px] font-medium ${
                          isCompleted
                            ? "bg-[var(--cs2do-past-exam-badge-bg)] text-on-accent"
                            : "bg-accent text-on-accent"
                        }`}
                      >
                        Exam
                      </span>
                    )}
                    <span className="font-mono-tabular text-xs text-ink-muted">
                      Unscheduled
                    </span>
                    {isCompleted && onToggleComplete && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleComplete(ev);
                        }}
                        aria-label={`Mark ${ev.title} as undone`}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-hairline bg-surface-solid px-1.5 py-0.5 text-[11px] font-medium text-ink transition-colors hover:bg-hover"
                      >
                        <RotateCcw className="h-2.5 w-2.5" />
                        <span>Undo</span>
                      </button>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
