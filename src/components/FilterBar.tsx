"use client";

import { LayoutGroup, m } from "motion/react";
import { CalendarDays, List, Search, X } from "lucide-react";
import type { CategoryFilter, TrackTab, ViewMode } from "@/types/cs2do";

interface FilterBarProps {
  hasMySubjects: boolean;
  trackTab: TrackTab;
  onTrackTabChange: (tab: TrackTab) => void;
  selectedCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

const CATEGORIES: Array<{ id: CategoryFilter; label: string }> = [
  { id: "exams_deadlines", label: "Exams & Deadlines" },
  { id: "exam", label: "Exams" },
  { id: "task", label: "Deadlines" },
];

export function FilterBar({
  hasMySubjects,
  trackTab,
  onTrackTabChange,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
}: FilterBarProps) {
  const mobileTracks: Array<{ id: TrackTab; label: string }> = hasMySubjects
    ? [
        { id: "my", label: "My Subjects" },
        { id: "all", label: "All Tracks" },
        { id: "statcomp", label: "StatComp" },
        { id: "hi", label: "HI" },
      ]
    : [
        { id: "all", label: "All Tracks" },
        { id: "statcomp", label: "StatComp" },
        { id: "hi", label: "HI" },
      ];

  return (
    <section aria-label="Deadline toolbar" className="space-y-3">
      {/* Mobile-only horizontal track chips & inline search */}
      <div className="space-y-2.5 lg:hidden">
        <div
          role="tablist"
          aria-label="BSCS Track"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {mobileTracks.map((tab) => {
            const active = trackTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onTrackTabChange(tab.id)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium transition-colors ${
                  active
                    ? "border-[#7B1113] bg-[#7B1113] text-[#FFFFFF]"
                    : "border-[#E1DDD3] bg-[#FFFFFF] text-[#171B1F] hover:bg-[#F3F0E8]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center md:hidden">
          <span className="sr-only">Search deadlines or courses</span>
          <Search
            className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#5A626A]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search deadlines, courses..."
            className="w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] py-2 pl-9 pr-8 text-[13.5px] text-[#171B1F] placeholder:text-[#5A626A] focus:border-[#7B1113] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 text-[#5A626A] hover:text-[#171B1F]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
      </div>

      {/* Main Toolbar Row: Lean Category Tabs + List | Calendar Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1DDD3] pb-3">
        <LayoutGroup id="category-tabs">
          <div
            role="tablist"
            aria-label="Deadline categories"
            className="inline-flex flex-wrap items-center gap-1"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onCategoryChange(cat.id)}
                  className={`relative rounded-[4px] px-3 py-1.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "text-[#FFFFFF]"
                      : "text-[#5A626A] hover:bg-[#F3F0E8] hover:text-[#171B1F]"
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId="category-tab-pill"
                      className="pointer-events-none absolute inset-0 rounded-[4px] bg-[#171B1F]"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        <LayoutGroup id="view-switch">
          <div
            role="tablist"
            aria-label="View mode"
            className="inline-flex items-center rounded-[4px] border border-[#E1DDD3] bg-[#EFECE4] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "list"}
              onClick={() => onViewModeChange("list")}
              className={`relative inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                viewMode === "list"
                  ? "text-[#171B1F]"
                  : "text-[#5A626A] hover:text-[#171B1F]"
              }`}
            >
              {viewMode === "list" && (
                <m.span
                  layoutId="view-mode-pill"
                  className="pointer-events-none absolute inset-0 rounded-[2px] border border-[#E1DDD3] bg-[#FFFFFF]"
                  transition={{ type: "spring", stiffness: 480, damping: 38 }}
                />
              )}
              <List className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">List View</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "calendar"}
              onClick={() => onViewModeChange("calendar")}
              className={`relative inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                viewMode === "calendar"
                  ? "text-[#171B1F]"
                  : "text-[#5A626A] hover:text-[#171B1F]"
              }`}
            >
              {viewMode === "calendar" && (
                <m.span
                  layoutId="view-mode-pill"
                  className="pointer-events-none absolute inset-0 rounded-[2px] border border-[#E1DDD3] bg-[#FFFFFF]"
                  transition={{ type: "spring", stiffness: 480, damping: 38 }}
                />
              )}
              <CalendarDays className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Calendar View</span>
            </button>
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}
