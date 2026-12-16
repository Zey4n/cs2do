"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import {
  CalendarDays,
  ChevronDown,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  const activeFilterCount =
    (searchQuery.trim().length > 0 ? 1 : 0) +
    (selectedCategory !== "exams_deadlines" ? 1 : 0);

  const renderTrackChips = (extraClass = "") => (
    <div
      role="tablist"
      aria-label="BSCS Track"
      className={`flex items-center gap-1.5 overflow-x-auto pb-0.5 ${extraClass}`}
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
  );

  const renderCategoryTabs = (idPrefix: string) => (
    <LayoutGroup id={`${idPrefix}-category-tabs`}>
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
                  layoutId={`${idPrefix}-category-tab-pill`}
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
  );

  const renderViewSwitch = (idPrefix: string) => (
    <LayoutGroup id={`${idPrefix}-view-switch`}>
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
              layoutId={`${idPrefix}-view-mode-pill`}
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
              layoutId={`${idPrefix}-view-mode-pill`}
              className="pointer-events-none absolute inset-0 rounded-[2px] border border-[#E1DDD3] bg-[#FFFFFF]"
              transition={{ type: "spring", stiffness: 480, damping: 38 }}
            />
          )}
          <CalendarDays className="relative z-10 h-3.5 w-3.5" />
          <span className="relative z-10">Calendar View</span>
        </button>
      </div>
    </LayoutGroup>
  );

  return (
    <section aria-label="Deadline toolbar" className="space-y-3">
      {/* Mobile (< 768px): View switcher + Expandable Filters toggle */}
      <div className="md:hidden">
        <div className="flex items-center justify-between gap-2 border-b border-[#E1DDD3] pb-3">
          {renderViewSwitch("mobile")}

          <button
            type="button"
            aria-expanded={mobileFiltersOpen}
            aria-controls="mobile-filters-panel"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
              mobileFiltersOpen || activeFilterCount > 0
                ? "border-[#7B1113]/40 bg-[#FDF1F1] text-[#7B1113]"
                : "border-[#E1DDD3] bg-[#FFFFFF] text-[#171B1F] hover:bg-[#F3F0E8]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#7B1113] px-1.5 py-0.2 font-mono-tabular text-[11px] font-semibold text-[#FFFFFF]">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                mobileFiltersOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {mobileFiltersOpen && (
            <m.div
              id="mobile-filters-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-2.5 space-y-2.5 rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] p-3">
                {renderTrackChips()}

                <label className="relative flex items-center">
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
                    className="w-full rounded-[4px] border border-[#E1DDD3] bg-[#F8F6F1] py-2 pl-9 pr-8 text-[13.5px] text-[#171B1F] placeholder:text-[#5A626A] focus:border-[#7B1113] focus:bg-[#FFFFFF] focus:outline-none"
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

                {renderCategoryTabs("mobile")}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tablet & Desktop (>= 768px): Unchanged full toolbar */}
      <div className="hidden space-y-3 md:block">
        {renderTrackChips("lg:hidden")}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1DDD3] pb-3">
          {renderCategoryTabs("desktop")}
          {renderViewSwitch("desktop")}
        </div>
      </div>
    </section>
  );
}
