"use client";

import { useMemo } from "react";
import { CalendarClock, ExternalLink, Plus } from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  formatDeadlineDateSummary,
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
  exam: { label: "Exam", style: "bg-rose-50 text-rose-800 border-rose-200" },
  task: { label: "Deadline", style: "bg-slate-100 text-slate-700 border-slate-200" },
  activity: { label: "Deadline", style: "bg-slate-100 text-slate-700 border-slate-200" },
  academic: { label: "UPM Calendar", style: "bg-stone-100 text-stone-700 border-stone-200" },
  holiday: { label: "Holiday", style: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  suspension: { label: "UPM Calendar", style: "bg-red-100 text-red-900 border-red-300" },
};

export function ListView({
  deadlines,
  courses,
  activeTrackTab,
  onSelectDeadline,
  onOpenAddDeadline,
  referenceDate,
}: ListViewProps) {
  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const grouped = useMemo(
    () => groupDeadlinesByUrgency(deadlines, referenceDate),
    [deadlines, referenceDate]
  );

  if (grouped.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D3C7B4] bg-[#FAF5EB] px-6 py-12 text-center">
        <CalendarClock className="mx-auto h-8 w-8 text-[#98A2B3]" />
        <h3 className="mt-3 text-base font-semibold text-[#101828]">
          No deadlines match these filters
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[#667085]">
          Try switching track tabs, clearing your search query, or add a new deadline for the block.
        </p>
        <button
          type="button"
          onClick={onOpenAddDeadline}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#7B1113] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#610D0F]"
        >
          <Plus className="h-4 w-4" />
          <span>Add deadline</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {grouped.map((group) => (
        <div key={group.bucket} className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-[#101828]">
              {group.bucket}
            </h2>
            <span className="font-mono-tabular text-xs text-[#667085]">
              {group.items.length}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] divide-y divide-[#ECE4D5]">
            {group.items.map((item) => {
              const course = item.course_id ? courseById.get(item.course_id) : null;
              const token = course
                ? COLOR_TOKEN_STYLES[course.color_token]
                : COLOR_TOKEN_STYLES.slate;
              const cat = CATEGORY_BADGE[item.category];
              const dateLabel = formatDeadlineDateSummary(item);

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectDeadline(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectDeadline(item);
                    }
                  }}
                  className={`flex cursor-pointer flex-col gap-2 border-l-4 px-4 py-3.5 transition hover:bg-[#F4EDE1] sm:flex-row sm:items-center sm:justify-between ${token.border}`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {course ? (
                        <span
                          className={`inline-flex items-center rounded border px-2 py-0.5 font-mono-tabular text-xs font-semibold ${token.badge}`}
                        >
                          {course.code}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 font-mono-tabular text-xs font-medium text-[#475467]">
                          UPM
                        </span>
                      )}

                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${cat.style}`}
                      >
                        {cat.label}
                      </span>

                      {item.section_label && (
                        <span className="inline-flex items-center rounded border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 font-mono-tabular text-[11px] font-medium text-[#344054]">
                          {item.section_label}
                        </span>
                      )}

                      {activeTrackTab === "all" && item.track !== "both" && (
                        <span className="inline-flex items-center rounded border border-[#E2D9C8] bg-[#FAF5EB] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                          {getTrackLabel(item.track)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#101828]">
                        {item.group_label && item.group_label !== item.title
                          ? `${item.group_label} — ${item.title}`
                          : item.title}
                      </p>
                      {item.reference_url && (
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#667085]" />
                      )}
                    </div>

                    <p className="text-xs text-[#667085]">
                      Posted by{" "}
                      <span className="font-medium text-[#475467]">
                        {item.author_display_name}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
                    <span className="font-mono-tabular text-xs font-medium text-[#101828]">
                      {dateLabel}
                    </span>
                    {item.date_precision === "approximate" && (
                      <span className="text-[11px] text-amber-700">
                        Tentative
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
