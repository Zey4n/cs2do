"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import {
  CalendarDays,
  ChevronDown,
  List,
  SlidersHorizontal,
  UserCog,
} from "lucide-react";
import type { CategoryFilter, TrackTab, ViewMode } from "@/types/cs2do";

interface FilterBarProps {
  mastheadTitle: string;
  mastheadSubtitle?: string | null;
  mastheadSummary: string;
  isSubjectView?: boolean;
  showProfileButton?: boolean;
  profileButtonLabel?: string;
  onOpenManageSubjects?: () => void;
  hasMySubjects: boolean;
  trackTab: TrackTab;
  onTrackTabChange: (tab: TrackTab) => void;
  selectedCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

const CATEGORIES: Array<{ id: CategoryFilter; label: string }> = [
  { id: "exams_deadlines", label: "Exams & Deadlines" },
  { id: "exam", label: "Exams" },
  { id: "task", label: "Deadlines" },
];

export function FilterBar({
  mastheadTitle,
  mastheadSubtitle = null,
  mastheadSummary,
  isSubjectView = false,
  showProfileButton = false,
  profileButtonLabel = "Edit Profile & Subjects",
  onOpenManageSubjects,
  hasMySubjects,
  trackTab,
  onTrackTabChange,
  selectedCategory,
  onCategoryChange,
  viewMode,
  onViewModeChange,
}: FilterBarProps) {
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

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

  const activeFilterCount = selectedCategory !== "exams_deadlines" ? 1 : 0;
  const showMobileProfile =
    !isSubjectView && showProfileButton && Boolean(onOpenManageSubjects);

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
            className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium transition-colors active:scale-[0.97] ${
              active
                ? "border-accent bg-accent text-on-accent"
                : "border-hairline bg-surface text-ink hover:border-hairline-strong hover:bg-hover"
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
                  ? "text-on-ink"
                  : "text-ink-muted hover:bg-hover hover:text-ink"
              }`}
            >
              {active && (
                <m.span
                  layoutId={`${idPrefix}-category-tab-pill`}
                  className="pointer-events-none absolute inset-0 rounded-[4px] bg-ink"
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

  const renderViewSwitch = (idPrefix: string, fullWidth = false) => (
    <LayoutGroup id={`${idPrefix}-view-switch`}>
      <div
        role="tablist"
        aria-label="View mode"
        className={`cs2do-glass-subtle items-center rounded-[4px] border border-hairline bg-rail p-0.5 ${
          fullWidth ? "grid w-full grid-cols-2" : "inline-flex"
        }`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "list"}
          onClick={() => onViewModeChange("list")}
          className={`relative inline-flex items-center justify-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
            viewMode === "list"
              ? "text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {viewMode === "list" && (
            <m.span
              layoutId={`${idPrefix}-view-mode-pill`}
              className="pointer-events-none absolute inset-0 rounded-[2px] border border-hairline bg-surface"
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
          className={`relative inline-flex items-center justify-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
            viewMode === "calendar"
              ? "text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {viewMode === "calendar" && (
            <m.span
              layoutId={`${idPrefix}-view-mode-pill`}
              className="pointer-events-none absolute inset-0 rounded-[2px] border border-hairline bg-surface"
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
      {/* Mobile (< 768px): Compact 1-line bar + Unified expandable controls panel */}
      <div className="md:hidden">
        <div
          className={`flex justify-between gap-2 border-b border-hairline pb-3 ${
            mastheadSubtitle ? "items-start" : "items-center"
          }`}
        >
          <div className="min-w-0">
            <h1 className="truncate font-serif-display text-[24px] font-semibold leading-tight tracking-tight text-ink">
              {mastheadTitle}
            </h1>
            {mastheadSubtitle && (
              <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
                {mastheadSubtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            aria-expanded={mobileControlsOpen}
            aria-controls="mobile-controls-panel"
            onClick={() => setMobileControlsOpen((prev) => !prev)}
            className={`inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-[4px] border px-2.5 text-[12.5px] font-medium transition-colors active:scale-[0.98] ${
              mobileControlsOpen || activeFilterCount > 0
                ? "border-accent/40 bg-accent-tint text-accent"
                : "border-hairline bg-surface text-ink hover:border-hairline-strong hover:bg-hover"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-accent px-1.5 py-0.2 font-mono-tabular text-[11px] font-semibold text-on-accent">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                mobileControlsOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {mobileControlsOpen && (
            <m.div
              id="mobile-controls-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="cs2do-glass-subtle mt-3 space-y-3 rounded-[6px] border border-hairline bg-surface p-3">
                {showMobileProfile && onOpenManageSubjects && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileControlsOpen(false);
                      onOpenManageSubjects();
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-[4px] border border-hairline bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:bg-hover hover:text-accent active:scale-[0.98]"
                  >
                    <UserCog className="h-3.5 w-3.5" />
                    <span>{profileButtonLabel}</span>
                  </button>
                )}

                <div
                  className={
                    showMobileProfile ? "border-t border-hairline pt-3" : ""
                  }
                >
                  {renderViewSwitch("mobile", true)}
                </div>

                <div className="space-y-2.5 border-t border-hairline pt-3">
                  {!isSubjectView && renderTrackChips()}
                  {renderCategoryTabs("mobile")}
                </div>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tablet & Desktop (>= 768px): Unchanged full Masthead + Toolbar */}
      <div className="hidden space-y-5 md:block">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-2.5">
            <h1 className="font-serif-display text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[28px]">
              {mastheadSubtitle
                ? `${mastheadTitle} · ${mastheadSubtitle}`
                : mastheadTitle}
            </h1>
            {showProfileButton && onOpenManageSubjects && (
              <button
                type="button"
                onClick={onOpenManageSubjects}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:bg-hover hover:text-accent active:scale-[0.98]"
              >
                <UserCog className="h-3.5 w-3.5" />
                <span>{profileButtonLabel}</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] text-ink-muted">
            <span className="font-mono-tabular text-[11.5px] tracking-[-0.01em] sm:text-[12.5px] sm:tracking-normal">
              {mastheadSummary}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {renderTrackChips("lg:hidden")}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
            {renderCategoryTabs("desktop")}
            {renderViewSwitch("desktop")}
          </div>
        </div>
      </div>
    </section>
  );
}
