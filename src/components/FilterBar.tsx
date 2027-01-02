"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import {
  ChevronDown,
  Plus,
  SlidersHorizontal,
  UserCog,
} from "lucide-react";
import type { CategoryFilter, TrackTab } from "@/types/cs2do";

interface FilterBarProps {
  /** Compact display: leaves out the heading, summary, and profile button. */
  compact?: boolean;
  mastheadTitle: string;
  mastheadSubtitle?: string | null;
  mastheadSummary: string;
  isSubjectView?: boolean;
  showProfileButton?: boolean;
  profileButtonLabel?: string;
  onOpenManageSubjects?: () => void;
  onOpenAddDeadline?: () => void;
  hasMySubjects: boolean;
  trackTab: TrackTab;
  onTrackTabChange: (tab: TrackTab) => void;
  selectedCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
}

const CATEGORIES: Array<{ id: CategoryFilter; label: string }> = [
  { id: "exams_deadlines", label: "Exams & Deadlines" },
  { id: "exam", label: "Exams" },
  { id: "task", label: "Deadlines" },
];

export function FilterBar({
  compact = false,
  mastheadTitle,
  mastheadSubtitle = null,
  mastheadSummary,
  isSubjectView = false,
  showProfileButton = false,
  profileButtonLabel = "Edit Profile & Subjects",
  onOpenManageSubjects,
  onOpenAddDeadline,
  hasMySubjects,
  trackTab,
  onTrackTabChange,
  selectedCategory,
  onCategoryChange,
}: FilterBarProps) {
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const mobileTracks: Array<{ id: TrackTab; label: string }> = hasMySubjects
    ? [
        { id: "my", label: "My Subjects" },
        { id: "all", label: "All Tracks" },
        { id: "statcomp", label: "Statistical Computing" },
        { id: "hi", label: "Health Informatics" },
      ]
    : [
        { id: "all", label: "All Tracks" },
        { id: "statcomp", label: "Statistical Computing" },
        { id: "hi", label: "Health Informatics" },
      ];

  const fullTitle = mastheadSubtitle
    ? `${mastheadTitle} · ${mastheadSubtitle}`
    : mastheadTitle;
  // With the heading gone, still say so when the board is narrowed to one
  // subject or switched to another track.
  const showCompactScope =
    compact &&
    (isSubjectView || trackTab !== (hasMySubjects ? "my" : "all"));

  const activeFilterCount = selectedCategory !== "exams_deadlines" ? 1 : 0;

  const renderTrackChips = (extraClass = "") => (
    <div
      role="tablist"
      aria-label="BSCS Track"
      className={`flex flex-wrap items-center gap-1.5 ${extraClass}`}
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
                  ? "text-on-forest"
                  : "text-ink-muted hover:bg-hover hover:text-ink"
              }`}
            >
              {active && (
                <m.span
                  layoutId={`${idPrefix}-category-tab-pill`}
                  className="pointer-events-none absolute inset-0 rounded-[4px] bg-forest"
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

  return (
    <section aria-label="Deadline toolbar" className="space-y-3">
      {/* Mobile (< 768px): Compact 1-line bar + expandable filters panel */}
      <div className="md:hidden">
        <div
          className={`flex justify-between gap-2.5 border-b border-hairline pb-3 ${
            mastheadSubtitle ? "items-start" : "items-center"
          }`}
        >
          <div className="min-w-0 flex-1">
            <h1 className="font-serif-display text-[20px] font-semibold leading-[1.18] tracking-tight text-ink [text-wrap:balance] sm:text-[22px]">
              {mastheadTitle}
            </h1>
            {mastheadSubtitle && (
              <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">
                {mastheadSubtitle}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onOpenAddDeadline && (
              <button
                type="button"
                onClick={onOpenAddDeadline}
                className="inline-flex h-[34px] shrink-0 items-center gap-1 rounded-[4px] bg-accent px-2.5 text-[12.5px] font-medium whitespace-nowrap text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            )}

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
              <div className="cs2do-glass-subtle mt-3 space-y-2.5 rounded-[6px] border border-hairline bg-surface p-3">
                {!isSubjectView && renderTrackChips()}
                {renderCategoryTabs("mobile")}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tablet & Desktop (>= 768px): Masthead + Category Toolbar */}
      <div className="hidden space-y-5 md:block">
        {compact ? (
          <h1 className="sr-only">{fullTitle}</h1>
        ) : (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-2.5">
              <h1 className="font-serif-display text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[28px]">
                {fullTitle}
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
        )}

        <div className="space-y-3">
          {renderTrackChips("lg:hidden")}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
            {renderCategoryTabs("desktop")}
            {showCompactScope && (
              <span
                aria-hidden="true"
                className="truncate text-[13px] font-medium text-ink-muted"
              >
                {fullTitle}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
