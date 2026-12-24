"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import { Check, LogOut, ShieldCheck, UserCog, X } from "lucide-react";
import { CS2DOLogo } from "@/components/CS2DOLogo";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import type { Course, ThemeId, TrackTab } from "@/types/cs2do";

interface LedgerSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  desktopOpen: boolean;
  hasMySubjects: boolean;
  mySubjectsCount: number;
  trackTab: TrackTab;
  onTrackTabChange: (tab: TrackTab) => void;
  courses: Course[];
  selectedCourseId: string | "all";
  onCourseChange: (courseId: string | "all") => void;
  includeUpmCalendar: boolean;
  onIncludeUpmCalendarChange: (value: boolean) => void;
  includeHolidays: boolean;
  onIncludeHolidaysChange: (value: boolean) => void;
  canManageSubjects: boolean;
  onOpenManageSubjects: () => void;
  activeTheme?: ThemeId;
  onSelectTheme?: (theme: ThemeId) => void;
  showModeration?: boolean;
  pendingCount?: number;
  showSignOut?: boolean;
  onSignOut?: () => void;
}

interface SidebarContentProps
  extends Omit<LedgerSidebarProps, "mobileOpen" | "onCloseMobile" | "desktopOpen"> {
  idPrefix: string;
  onAfterSelect?: () => void;
}

function SidebarContent({
  idPrefix,
  hasMySubjects,
  mySubjectsCount,
  trackTab,
  onTrackTabChange,
  courses,
  selectedCourseId,
  onCourseChange,
  includeUpmCalendar,
  onIncludeUpmCalendarChange,
  includeHolidays,
  onIncludeHolidaysChange,
  canManageSubjects,
  onOpenManageSubjects,
  activeTheme = "classic",
  onSelectTheme,
  showModeration = false,
  pendingCount = 0,
  showSignOut = false,
  onSignOut,
  onAfterSelect,
}: SidebarContentProps) {
  const selectTrack = (tab: TrackTab) => {
    onTrackTabChange(tab);
    onAfterSelect?.();
  };

  const selectCourse = (courseId: string | "all") => {
    onCourseChange(courseId);
    onAfterSelect?.();
  };

  return (
    <div className="flex min-h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-5">
        {/* Track Navigation */}
        <LayoutGroup id={`${idPrefix}-tracks`}>
          <nav aria-label="Track navigation" className="space-y-1">
            {hasMySubjects && (
              <button
                type="button"
                onClick={() => selectTrack("my")}
                aria-current={trackTab === "my" ? "page" : undefined}
                className={`relative flex w-full items-center justify-between rounded-[4px] px-3 py-2 text-left text-[13.5px] font-medium transition-colors ${
                  trackTab === "my"
                    ? "text-on-accent"
                    : "text-ink hover:bg-hover"
                }`}
              >
                {trackTab === "my" && (
                  <m.span
                    layoutId={`${idPrefix}-track-pill`}
                    className="pointer-events-none absolute inset-0 rounded-[4px] bg-accent"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  />
                )}
                <span className="relative z-10">My Subjects</span>
                <span
                  className={`relative z-10 font-mono-tabular text-xs ${
                    trackTab === "my" ? "text-on-accent/85" : "text-ink-muted"
                  }`}
                >
                  {mySubjectsCount}
                </span>
              </button>
            )}

            <div>
              <button
                type="button"
                onClick={() => selectTrack("all")}
                aria-current={trackTab === "all" ? "page" : undefined}
                className={`relative flex w-full items-center justify-between rounded-[4px] px-3 py-2 text-left text-[13.5px] font-medium transition-colors active:scale-[0.99] ${
                  trackTab === "all"
                    ? "text-on-accent"
                    : "text-ink hover:bg-hover"
                }`}
              >
                {trackTab === "all" && (
                  <m.span
                    layoutId={`${idPrefix}-track-pill`}
                    className="pointer-events-none absolute inset-0 rounded-[4px] bg-accent"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  />
                )}
                <span className="relative z-10">All Tracks</span>
              </button>

              <div className="ml-3 mt-1 space-y-0.5 border-l border-hairline-strong pl-2.5">
                <button
                  type="button"
                  onClick={() => selectTrack("statcomp")}
                  aria-current={trackTab === "statcomp" ? "page" : undefined}
                  className={`relative flex w-full items-center rounded-[4px] px-2.5 py-1.5 text-left text-[13px] transition-colors active:scale-[0.99] ${
                    trackTab === "statcomp"
                      ? "font-medium text-on-accent"
                      : "text-ink-muted hover:bg-hover hover:text-ink"
                  }`}
                >
                  {trackTab === "statcomp" && (
                    <m.span
                      layoutId={`${idPrefix}-track-pill`}
                      className="pointer-events-none absolute inset-0 rounded-[4px] bg-accent"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    />
                  )}
                  <span className="relative z-10">Statistical Computing</span>
                </button>

                <button
                  type="button"
                  onClick={() => selectTrack("hi")}
                  aria-current={trackTab === "hi" ? "page" : undefined}
                  className={`relative flex w-full items-center rounded-[4px] px-2.5 py-1.5 text-left text-[13px] transition-colors active:scale-[0.99] ${
                    trackTab === "hi"
                      ? "font-medium text-on-accent"
                      : "text-ink-muted hover:bg-hover hover:text-ink"
                  }`}
                >
                  {trackTab === "hi" && (
                    <m.span
                      layoutId={`${idPrefix}-track-pill`}
                      className="pointer-events-none absolute inset-0 rounded-[4px] bg-accent"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    />
                  )}
                  <span className="relative z-10">Health Informatics</span>
                </button>
              </div>
            </div>
          </nav>
        </LayoutGroup>

        {/* Subjects Filter List */}
        <div className="space-y-2 border-t border-hairline pt-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-[12.5px] font-medium text-ink-muted">
              Subjects
            </span>
            {selectedCourseId !== "all" && (
              <button
                type="button"
                onClick={() => selectCourse("all")}
                className="text-xs font-medium text-accent hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <ul className="space-y-1">
            {courses.map((course) => {
              const active = selectedCourseId === course.id;
              const token = COLOR_TOKEN_STYLES[course.color_token];
              return (
                <li key={course.id}>
                  <button
                    type="button"
                    onClick={() => selectCourse(active ? "all" : course.id)}
                    className={`flex w-full items-start gap-2.5 rounded-[4px] px-2.5 py-2 text-left transition-colors active:scale-[0.99] ${
                      active
                        ? "border border-hairline bg-surface text-ink"
                        : "border border-transparent text-ink hover:bg-hover"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${token.dot}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block font-mono-tabular text-[12.5px] leading-tight ${
                          active ? "font-semibold" : "font-medium"
                        }`}
                      >
                        {course.code}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-muted">
                        {course.title}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Show Checkboxes (UPM Academic Calendar & Holidays) */}
        <div className="space-y-2 border-t border-hairline pt-4">
          <span className="block px-1 text-[12.5px] font-medium text-ink-muted">
            Show
          </span>

          <div className="space-y-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={includeUpmCalendar}
              onClick={() => onIncludeUpmCalendarChange(!includeUpmCalendar)}
              className="flex w-full items-center gap-2.5 rounded-[4px] px-2 py-1.5 text-left text-[13px] text-ink transition-colors hover:bg-hover"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                  includeUpmCalendar
                    ? "border-forest bg-forest text-on-forest"
                    : "border-hairline-strong bg-surface"
                }`}
              >
                {includeUpmCalendar && <Check className="h-3 w-3 stroke-[2.5]" />}
              </span>
              <span>UPM Academic Calendar</span>
            </button>

            <button
              type="button"
              role="checkbox"
              aria-checked={includeHolidays}
              onClick={() => onIncludeHolidaysChange(!includeHolidays)}
              className="flex w-full items-center gap-2.5 rounded-[4px] px-2 py-1.5 text-left text-[13px] text-ink transition-colors hover:bg-hover"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                  includeHolidays
                    ? "border-forest bg-forest text-on-forest"
                    : "border-hairline-strong bg-surface"
                }`}
              >
                {includeHolidays && <Check className="h-3 w-3 stroke-[2.5]" />}
              </span>
              <span>Holidays</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      {(canManageSubjects || showModeration || (showSignOut && onSignOut)) && (
        <div className="space-y-2.5 border-t border-hairline pt-4">
          {canManageSubjects && onSelectTheme && (
            <ThemeSwitcher
              activeTheme={activeTheme}
              onSelectTheme={onSelectTheme}
            />
          )}

          {canManageSubjects && (
            <button
              type="button"
              onClick={() => {
                onOpenManageSubjects();
                onAfterSelect?.();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-hairline bg-surface px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
            >
              <UserCog className="h-3.5 w-3.5 text-ink-muted" />
              <span>Edit Profile &amp; Subjects</span>
            </button>
          )}

          {showModeration && (
            <Link
              href="/admin"
              title="Moderation Console"
              onClick={() => onAfterSelect?.()}
              className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-hairline bg-surface px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-accent" />
              <span>Moderation</span>
              {pendingCount > 0 && (
                <span className="rounded-[2px] bg-accent px-1.5 py-0.2 font-mono-tabular text-[11px] font-semibold text-on-accent">
                  {pendingCount}
                </span>
              )}
            </Link>
          )}

          {showSignOut && onSignOut && (
            <button
              type="button"
              onClick={() => {
                onAfterSelect?.();
                onSignOut();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-hairline bg-surface px-3 py-2 text-[13px] font-medium text-ink-muted transition-colors hover:border-accent/40 hover:bg-accent-tint hover:text-accent active:scale-[0.98]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log out</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function LedgerSidebar(props: LedgerSidebarProps) {
  const { mobileOpen, onCloseMobile, desktopOpen, ...rest } = props;

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mobileOpen, onCloseMobile]);

  useBodyScrollLock(mobileOpen);

  return (
    <>
      {/* Persistent Collapsible Desktop Limestone Rail */}
      <m.aside
        initial={false}
        animate={{
          width: desktopOpen ? 264 : 0,
          opacity: desktopOpen ? 1 : 0,
        }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden={!desktopOpen}
        className={`cs2do-glass hidden shrink-0 overflow-hidden bg-rail lg:block lg:h-full ${
          desktopOpen
            ? "border-r border-hairline"
            : "pointer-events-none border-r-0"
        }`}
      >
        <div className="h-full w-[264px] overflow-y-auto">
          <SidebarContent idPrefix="desktop" {...rest} />
        </div>
      </m.aside>

      {/* Animated Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex overscroll-none lg:hidden">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              onClick={onCloseMobile}
              className="fixed inset-0 touch-none bg-[var(--cs2do-backdrop)]"
              aria-hidden="true"
            />
            <m.aside
              role="dialog"
              aria-modal="true"
              aria-label="Track and subject filters"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className="relative z-10 flex h-full w-[292px] max-w-[85vw] flex-col border-r border-hairline bg-rail-solid"
            >
              <div className="flex touch-none items-center justify-between gap-2 border-b border-hairline px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <CS2DOLogo size="xs" />
                  <span className="translate-y-[0.5px] truncate font-mono text-[10.5px] font-medium tracking-[-0.02em] text-ink-muted">
                    <span
                      className="mr-1 font-semibold text-forest"
                      aria-hidden="true"
                    >
                      {"//"}
                    </span>
                    UP Manila · BSCS
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close filters"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted transition-colors hover:border-hairline-strong hover:text-ink active:scale-[0.96]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain">
                <SidebarContent
                  idPrefix="mobile"
                  {...rest}
                  onAfterSelect={onCloseMobile}
                />
              </div>
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
