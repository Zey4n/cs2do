"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  formatDeadlineDateSummary,
  getManilaDateKey,
} from "@/lib/filters";
import type { Course, PublicDeadline } from "@/types/cs2do";

interface CalendarViewProps {
  deadlines: PublicDeadline[];
  courses: Course[];
  onSelectDeadline: (deadline: PublicDeadline) => void;
  initialMonthKey?: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthIndex, 1)));
}

export function CalendarView({
  deadlines,
  courses,
  onSelectDeadline,
  initialMonthKey,
}: CalendarViewProps) {
  const defaultMonth = useMemo(() => {
    if (initialMonthKey) return initialMonthKey;
    const nowKey = getManilaDateKey(new Date()).slice(0, 7);
    if (nowKey >= "2027-01" && nowKey <= "2027-05") return nowKey;
    return "2027-02";
  }, [initialMonthKey]);

  const [monthKey, setMonthKey] = useState(defaultMonth);
  const [selectedDayKey, setSelectedDayKey] = useState<string>(
    `${defaultMonth}-01`
  );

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

  const todayKey = getManilaDateKey(new Date());
  const selectedDayEvents = eventsByDay.get(selectedDayKey) ?? [];

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-[#E2D9C8] bg-[#FAF5EB]">
        {/* Calendar Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D9C8] px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#101828]">
              {formatMonthLabel(year, monthIndex)}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMonthKey("2027-01");
                setSelectedDayKey("2027-01-18");
              }}
              className="rounded-md border border-[#E2D9C8] bg-[#FAF5EB] px-2.5 py-1 text-xs font-medium text-[#475467] hover:bg-[#F4EDE1]"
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
              className="rounded-md border border-[#E2D9C8] bg-[#FAF5EB] px-2.5 py-1 text-xs font-medium text-[#475467] hover:bg-[#F4EDE1]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="rounded-md border border-[#E2D9C8] bg-[#FAF5EB] p-1.5 text-[#475467] hover:bg-[#F4EDE1]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="rounded-md border border-[#E2D9C8] bg-[#FAF5EB] p-1.5 text-[#475467] hover:bg-[#F4EDE1]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday Row */}
        <div className="grid grid-cols-7 border-b border-[#E2D9C8] bg-[#F4EDE1]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-2 py-2 text-center text-xs font-medium text-[#667085]"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Month Grid */}
        <div className="grid grid-cols-7 divide-x divide-y divide-[#ECE4D5]">
          {Array.from({ length: leadingBlanks }).map((_, idx) => (
            <div
              key={`blank-${idx}`}
              className="min-h-[56px] bg-[#ECE4D5] sm:min-h-[108px]"
            />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dayKey = `${year}-${pad2(monthOneBased)}-${pad2(dayNum)}`;
            const dayEvents = eventsByDay.get(dayKey) ?? [];
            const isSelected = selectedDayKey === dayKey;
            const isToday = todayKey === dayKey;

            return (
              <div
                key={dayKey}
                onClick={() => setSelectedDayKey(dayKey)}
                className={`min-h-[56px] cursor-pointer p-1.5 transition sm:min-h-[108px] sm:p-2 ${
                  isSelected ? "bg-[#FDF2F2]/60" : "hover:bg-[#F4EDE1]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDayKey(dayKey);
                    }}
                    aria-label={`Select ${dayKey}`}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono-tabular text-xs font-medium ${
                      isToday
                        ? "bg-[#7B1113] text-white"
                        : isSelected
                        ? "bg-[#101828] text-white"
                        : "text-[#344054]"
                    }`}
                  >
                    {dayNum}
                  </button>
                  {dayEvents.length > 0 && (
                    <span className="font-mono-tabular text-[10px] font-semibold text-[#7B1113] sm:hidden">
                      {dayEvents.length}
                    </span>
                  )}
                </div>

                {/* Desktop Pills */}
                <div className="mt-1 hidden space-y-1 sm:block">
                  {dayEvents.slice(0, 3).map((ev) => {
                    const course = ev.course_id
                      ? courseById.get(ev.course_id)
                      : null;
                    const token = course
                      ? COLOR_TOKEN_STYLES[course.color_token]
                      : COLOR_TOKEN_STYLES.slate;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDeadline(ev);
                        }}
                        className={`block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] font-medium transition hover:opacity-85 ${token.badge}`}
                      >
                        {course ? `${course.code}: ` : ""}
                        {ev.title}
                      </button>
                    );
                  })}
                  {dayEvents.length > 3 && (
                    <span className="block px-1 text-[11px] font-medium text-[#667085]">
                      +{dayEvents.length - 3} more
                    </span>
                  )}
                </div>

                {/* Mobile Dots */}
                {dayEvents.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1 sm:hidden">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const course = ev.course_id
                        ? courseById.get(ev.course_id)
                        : null;
                      const token = course
                        ? COLOR_TOKEN_STYLES[course.color_token]
                        : COLOR_TOKEN_STYLES.slate;
                      return (
                        <span
                          key={ev.id}
                          className={`h-1.5 w-1.5 rounded-full ${token.dot}`}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Day Agenda (helpful on both mobile & dense desktop days) */}
        <div className="border-t border-[#E2D9C8] bg-[#F4EDE1] px-4 py-3">
          <div className="flex items-center justify-between">
            <h3 className="font-mono-tabular text-xs font-semibold text-[#101828]">
              Agenda for {selectedDayKey}
            </h3>
            <span className="text-xs text-[#667085]">
              {selectedDayEvents.length}{" "}
              {selectedDayEvents.length === 1 ? "item" : "items"}
            </span>
          </div>
          {selectedDayEvents.length === 0 ? (
            <p className="mt-1 text-xs text-[#667085]">
              No deadlines scheduled on this date.
            </p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {selectedDayEvents.map((ev) => {
                const course = ev.course_id
                  ? courseById.get(ev.course_id)
                  : null;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectDeadline(ev)}
                    className="flex w-full items-center justify-between rounded-lg border border-[#E2D9C8] bg-[#FAF5EB] px-3 py-2 text-left text-xs hover:border-[#7B1113]"
                  >
                    <span className="truncate font-medium text-[#101828]">
                      {course ? `${course.code} — ` : "UPM — "}
                      {ev.title}
                      {ev.section_label ? ` (${ev.section_label})` : ""}
                    </span>
                    <span className="ml-2 shrink-0 font-mono-tabular text-[#667085]">
                      {formatDeadlineDateSummary(ev)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Date TBA Tray */}
      {tbaDeadlines.length > 0 && (
        <div className="rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#7B1113]" />
            <h3 className="text-sm font-semibold text-[#101828]">
              Date TBA / Unscheduled ({tbaDeadlines.length})
            </h3>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {tbaDeadlines.map((ev) => {
              const course = ev.course_id
                ? courseById.get(ev.course_id)
                : null;
              const token = course
                ? COLOR_TOKEN_STYLES[course.color_token]
                : COLOR_TOKEN_STYLES.slate;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectDeadline(ev)}
                  className="flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] px-3 py-2.5 text-left transition hover:border-[#7B1113]"
                >
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-block rounded border px-1.5 py-0.5 font-mono-tabular text-[11px] font-semibold ${token.badge}`}
                    >
                      {course ? course.code : "UPM"}
                    </span>
                    <p className="mt-1 truncate text-sm font-medium text-[#101828]">
                      {ev.title}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-xs text-[#667085]">
                    TBA
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
