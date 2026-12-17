"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import { Check, ShieldCheck, UserCog, X } from "lucide-react";
import { CS2DOLogo } from "@/components/CS2DOLogo";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import type { Course, TrackTab } from "@/types/cs2do";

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
  showModeration?: boolean;
  pendingCount?: number;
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
  showModeration = false,
  pendingCount = 0,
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
                    ? "text-[#FFFFFF]"
                    : "text-[#171B1F] hover:bg-[#F3F0E8]"
                }`}
              >
                {trackTab === "my" && (
                  <m.span
                    layoutId={`${idPrefix}-track-pill`}
                    className="pointer-events-none absolute inset-0 rounded-[4px] bg-[#7B1113]"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  />
                )}
                <span className="relative z-10">My Subjects</span>
                <span
                  className={`relative z-10 font-mono-tabular text-xs ${
                    trackTab === "my" ? "text-[#FFFFFF]/85" : "text-[#5A626A]"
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
                className={`relative flex w-full items-center justify-between rounded-[4px] px-3 py-2 text-left text-[13.5px] font-medium transition-colors ${
                  trackTab === "all"
                    ? "text-[#FFFFFF]"
                    : "text-[#171B1F] hover:bg-[#F3F0E8]"
                }`}
              >
                {trackTab === "all" && (
                  <m.span
                    layoutId={`${idPrefix}-track-pill`}
                    className="pointer-events-none absolute inset-0 rounded-[4px] bg-[#7B1113]"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  />
                )}
                <span className="relative z-10">All Tracks</span>
              </button>

              <div className="ml-3 mt-1 space-y-0.5 border-l border-[#D5CFC2] pl-2.5">
                <button
                  type="button"
                  onClick={() => selectTrack("statcomp")}
                  aria-current={trackTab === "statcomp" ? "page" : undefined}
                  className={`relative flex w-full items-center rounded-[4px] px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                    trackTab === "statcomp"
                      ? "font-medium text-[#FFFFFF]"
                      : "text-[#5A626A] hover:bg-[#F3F0E8] hover:text-[#171B1F]"
                  }`}
                >
                  {trackTab === "statcomp" && (
                    <m.span
                      layoutId={`${idPrefix}-track-pill`}
                      className="pointer-events-none absolute inset-0 rounded-[4px] bg-[#7B1113]"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    />
                  )}
                  <span className="relative z-10">Statistical Computing</span>
                </button>

                <button
                  type="button"
                  onClick={() => selectTrack("hi")}
                  aria-current={trackTab === "hi" ? "page" : undefined}
                  className={`relative flex w-full items-center rounded-[4px] px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                    trackTab === "hi"
                      ? "font-medium text-[#FFFFFF]"
                      : "text-[#5A626A] hover:bg-[#F3F0E8] hover:text-[#171B1F]"
                  }`}
                >
                  {trackTab === "hi" && (
                    <m.span
                      layoutId={`${idPrefix}-track-pill`}
                      className="pointer-events-none absolute inset-0 rounded-[4px] bg-[#7B1113]"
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
        <div className="space-y-2 border-t border-[#E1DDD3] pt-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-[12.5px] font-medium text-[#5A626A]">
              Subjects
            </span>
            {selectedCourseId !== "all" && (
              <button
                type="button"
                onClick={() => selectCourse("all")}
                className="text-xs font-medium text-[#7B1113] hover:underline"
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
                    className={`flex w-full items-start gap-2.5 rounded-[4px] px-2.5 py-2 text-left transition-colors ${
                      active
                        ? "border border-[#E1DDD3] bg-[#FFFFFF] text-[#171B1F]"
                        : "border border-transparent text-[#171B1F] hover:bg-[#F3F0E8]"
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
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-[#5A626A]">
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
        <div className="space-y-2 border-t border-[#E1DDD3] pt-4">
          <span className="block px-1 text-[12.5px] font-medium text-[#5A626A]">
            Show
          </span>

          <div className="space-y-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={includeUpmCalendar}
              onClick={() => onIncludeUpmCalendarChange(!includeUpmCalendar)}
              className="flex w-full items-center gap-2.5 rounded-[4px] px-2 py-1.5 text-left text-[13px] text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                  includeUpmCalendar
                    ? "border-[#0F5132] bg-[#0F5132] text-[#FFFFFF]"
                    : "border-[#CFC9BC] bg-[#FFFFFF]"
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
              className="flex w-full items-center gap-2.5 rounded-[4px] px-2 py-1.5 text-left text-[13px] text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                  includeHolidays
                    ? "border-[#0F5132] bg-[#0F5132] text-[#FFFFFF]"
                    : "border-[#CFC9BC] bg-[#FFFFFF]"
                }`}
              >
                {includeHolidays && <Check className="h-3 w-3 stroke-[2.5]" />}
              </span>
              <span>Holidays</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Actions & Links */}
      <div className="space-y-2.5 border-t border-[#E1DDD3] pt-4">
        {canManageSubjects && (
          <button
            type="button"
            onClick={() => {
              onOpenManageSubjects();
              onAfterSelect?.();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
          >
            <UserCog className="h-3.5 w-3.5 text-[#5A626A]" />
            <span>Edit Profile &amp; Subjects</span>
          </button>
        )}

        {showModeration && (
          <Link
            href="/admin"
            title="Moderation Console"
            onClick={() => onAfterSelect?.()}
            className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#7B1113]" />
            <span>Moderation</span>
            {pendingCount > 0 && (
              <span className="rounded-[2px] bg-[#7B1113] px-1.5 py-0.2 font-mono-tabular text-[11px] font-semibold text-[#FFFFFF]">
                {pendingCount}
              </span>
            )}
          </Link>
        )}

        <nav
          aria-label="Footer links"
          className="flex items-center justify-center gap-4 pt-1 text-[11.5px] text-[#5A626A]"
        >
          <Link
            href="/about#about"
            onClick={() => onAfterSelect?.()}
            className="transition-colors hover:text-[#171B1F]"
          >
            About
          </Link>
          <Link
            href="/about#privacy"
            onClick={() => onAfterSelect?.()}
            className="transition-colors hover:text-[#171B1F]"
          >
            Privacy
          </Link>
          <Link
            href="/about#terms"
            onClick={() => onAfterSelect?.()}
            className="transition-colors hover:text-[#171B1F]"
          >
            Terms
          </Link>
        </nav>
      </div>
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

  useEffect(() => {
    if (!mobileOpen) return;

    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const zoom = parseFloat(getComputedStyle(html).zoom || "1") || 1;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.top = `-${scrollY / zoom}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, [mobileOpen]);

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
        className={`hidden shrink-0 overflow-hidden bg-[#EFECE4] lg:block lg:h-full ${
          desktopOpen
            ? "border-r border-[#E1DDD3]"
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
              className="fixed inset-0 touch-none bg-[#171B1F]/30"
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
              className="relative z-10 flex h-full w-[292px] max-w-[85vw] flex-col border-r border-[#E1DDD3] bg-[#EFECE4]"
            >
              <div className="flex touch-none items-center justify-between border-b border-[#E1DDD3] px-4 py-3">
                <CS2DOLogo size="sm" surfaceColor="#EFECE4" />
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close filters"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] text-[#5A626A] hover:text-[#171B1F]"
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
