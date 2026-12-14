"use client";

import { CalendarDays, List, Search, X } from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import type {
  CategoryFilter,
  Course,
  TrackTab,
  ViewMode,
} from "@/types/cs2do";

interface FilterBarProps {
  hasMySubjects: boolean;
  trackTab: TrackTab;
  onTrackTabChange: (tab: TrackTab) => void;
  sharedOnly: boolean;
  onSharedOnlyChange: (value: boolean) => void;
  courses: Course[];
  selectedCourseId: string | "all";
  onCourseChange: (courseId: string | "all") => void;
  selectedCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  totalVisibleCount: number;
}

const BASE_TRACK_TABS: Array<{ id: TrackTab; label: string; hint: string }> = [
  { id: "all", label: "All", hint: "Both tracks + Campus" },
  {
    id: "statcomp",
    label: "Statistical Computing",
    hint: "Statistical Computing + CMSC 121 + Campus",
  },
  {
    id: "hi",
    label: "Health Informatics",
    hint: "Health Informatics + CMSC 121 + Campus",
  },
];

const CATEGORIES: Array<{ id: CategoryFilter; label: string }> = [
  { id: "exams_deadlines", label: "Exams + Deadlines" },
  { id: "all", label: "All types" },
  { id: "exam", label: "Exams" },
  { id: "task", label: "Deadlines" },
  { id: "academic", label: "UPM Calendar" },
  { id: "holiday", label: "Holiday" },
];

export function FilterBar({
  hasMySubjects,
  trackTab,
  onTrackTabChange,
  sharedOnly,
  onSharedOnlyChange,
  courses,
  selectedCourseId,
  onCourseChange,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  totalVisibleCount,
}: FilterBarProps) {
  const tabs: Array<{ id: TrackTab; label: string; hint: string }> = hasMySubjects
    ? [
        {
          id: "my",
          label: "My Subjects",
          hint: "Only your confirmed subjects, lab sections & UPM Calendar",
        },
        ...BASE_TRACK_TABS,
      ]
    : BASE_TRACK_TABS;

  return (
    <section
      aria-label="Deadline filters"
      className="rounded-xl border border-[#E2D9C8] bg-[#FAF5EB] p-3.5 sm:p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Track Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="BSCS Track"
            className="inline-flex flex-wrap rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] p-1"
          >
            {tabs.map((tab) => {
              const active = trackTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onTrackTabChange(tab.id)}
                  title={tab.hint}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#7B1113] text-white"
                      : "text-[#475467] hover:text-[#101828]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {trackTab === "all" && (
            <button
              type="button"
              onClick={() => onSharedOnlyChange(!sharedOnly)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                sharedOnly
                  ? "border-[#7B1113] bg-[#FDF2F2] text-[#7B1113]"
                  : "border-[#E2D9C8] bg-[#FAF5EB] text-[#475467] hover:bg-[#F4EDE1]"
              }`}
            >
              Shared only
            </button>
          )}

          <span className="ml-1 font-mono-tabular text-xs text-[#667085]">
            {totalVisibleCount} {totalVisibleCount === 1 ? "item" : "items"}
          </span>
        </div>

        {/* Search + View Mode */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tasks..."
              className="w-full min-w-0 rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] py-1.5 pl-8 pr-7 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#7B1113] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] p-1">
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "list"
                  ? "bg-[#FAF5EB] text-[#101828] ring-1 ring-[#E2D9C8]"
                  : "text-[#667085] hover:text-[#101828]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("calendar")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "calendar"
                  ? "bg-[#FAF5EB] text-[#101828] ring-1 ring-[#E2D9C8]"
                  : "text-[#667085] hover:text-[#101828]"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              <span>Calendar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Course Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#ECE4D5] pt-3">
        <button
          type="button"
          onClick={() => onCourseChange("all")}
          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
            selectedCourseId === "all"
              ? "border-[#101828] bg-[#101828] text-white"
              : "border-[#E2D9C8] bg-[#FAF5EB] text-[#475467] hover:bg-[#F4EDE1]"
          }`}
        >
          All subjects
        </button>

        {courses.map((course) => {
          const active = selectedCourseId === course.id;
          const token = COLOR_TOKEN_STYLES[course.color_token];
          return (
            <button
              key={course.id}
              type="button"
              onClick={() =>
                onCourseChange(active ? "all" : course.id)
              }
              title={course.title}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "border-[#7B1113] bg-[#FDF2F2] text-[#7B1113]"
                  : "border-[#E2D9C8] bg-[#FAF5EB] text-[#344054] hover:bg-[#F4EDE1]"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${token.dot}`} />
              <span className="font-mono-tabular">{course.code}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() =>
            onCourseChange(selectedCourseId === "campus" ? "all" : "campus")
          }
          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
            selectedCourseId === "campus"
              ? "border-[#7B1113] bg-[#FDF2F2] text-[#7B1113]"
              : "border-[#E2D9C8] bg-[#FAF5EB] text-[#475467] hover:bg-[#F4EDE1]"
          }`}
        >
          UPM Calendar
        </button>
      </div>

      {/* Category Pills */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "bg-[#ECE4D5] text-[#101828] ring-1 ring-[#D3C7B4]"
                  : "text-[#667085] hover:bg-[#F4EDE1] hover:text-[#101828]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
