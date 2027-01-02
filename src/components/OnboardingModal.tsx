"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { BoardPreview } from "@/components/BoardPreview";
import { LedgerSelect } from "@/components/LedgerSelect";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  CS2DO_THEMES,
  DEFAULT_THEME_ID,
  applyThemeToDocument,
  normalizeThemeId,
} from "@/lib/constants/themes";
import { useBackToClose } from "@/lib/hooks/useBackToClose";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useDialog } from "@/lib/hooks/useDialog";
import {
  DEFAULT_BOARD_LAYOUT,
  getGreetingFirstName,
  normalizeBoardLayout,
} from "@/lib/filters";
import { POPUP_EXIT } from "@/lib/motion";
import type {
  BoardLayout,
  Course,
  SaveOnboardingInput,
  Semester,
  ThemeId,
  Track,
  UserCourseEnrollment,
  UserProfile,
} from "@/types/cs2do";

interface OnboardingModalProps {
  open: boolean;
  isFirstTime: boolean;
  semester: Semester;
  courses: Course[];
  currentUser: UserProfile | null;
  currentTheme?: ThemeId;
  initialEnrollments: UserCourseEnrollment[];
  onClose: () => void;
  onSave: (
    input: SaveOnboardingInput
  ) => Promise<{ ok: boolean; error?: string }>;
}

const LAYOUT_OPTIONS: Array<{
  id: BoardLayout;
  name: string;
  description: string;
}> = [
  {
    id: "default",
    name: "Default",
    description: "Greeting, clock, and subject summary on top",
  },
  {
    id: "compact",
    name: "Compact",
    description: "Straight to your filters and to-dos",
  },
];

type SetupStep = 1 | 2 | 3;

const SETUP_STEPS: Array<{ id: SetupStep; label: string }> = [
  { id: 1, label: "You" },
  { id: 2, label: "Board look" },
  { id: 3, label: "Subjects" },
];

const SECTION_PRESETS = ["All", "Lab 1A", "Lab 1B", "Custom"] as const;

export function OnboardingModal({
  open,
  isFirstTime,
  semester,
  courses,
  currentUser,
  currentTheme,
  initialEnrollments,
  onClose,
  onSave,
}: OnboardingModalProps) {
  const [step, setStep] = useState<SetupStep>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [firstName, setFirstName] = useState("");
  const [selectedTrack, setSelectedTrack] = useState<Exclude<Track, "both">>(
    "hi"
  );
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [initialTheme, setInitialTheme] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [selectedLayout, setSelectedLayout] =
    useState<BoardLayout>(DEFAULT_BOARD_LAYOUT);
  const [selectedMap, setSelectedMap] = useState<Map<string, string | null>>(
    new Map()
  );
  const [showOtherCourses, setShowOtherCourses] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCancel = () => {
    applyThemeToDocument(initialTheme, false);
    onClose();
  };

  const visible = Boolean(open && currentUser);
  const dialogRef = useDialog<HTMLDivElement>(visible, handleCancel, {
    isBusy: isFirstTime || saving,
  });
  const goToStep = (next: SetupStep) => {
    if (next > 1 && !firstName.trim()) {
      setErrorMsg("Please enter what CS2DO should call you.");
      return;
    }
    setErrorMsg(null);
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };
  const handleBack = () => {
    if (step > 1) goToStep((step - 1) as SetupStep);
  };
  useBackToClose(visible && step >= 2, handleBack);
  useBackToClose(visible && step >= 3, handleBack);
  useBodyScrollLock(visible);

  const activeCourses = useMemo(
    () =>
      courses
        .filter((c) => c.is_active)
        .sort(
          (a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code)
        ),
    [courses]
  );

  const buildDefaultSelectionForTrack = (
    track: Exclude<Track, "both">
  ): Map<string, string | null> => {
    const map = new Map<string, string | null>();
    for (const c of activeCourses) {
      if (c.track === track || c.track === "both") {
        map.set(c.id, null);
      }
    }
    return map;
  };

  const initializedSessionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !currentUser) {
      initializedSessionRef.current = null;
      return;
    }
    const sessionKey = currentUser.id;
    if (initializedSessionRef.current === sessionKey) return;
    initializedSessionRef.current = sessionKey;

    setStep(1);
    setErrorMsg(null);
    setFirstName(getGreetingFirstName(currentUser));

    const initialTrack: Exclude<Track, "both"> =
      currentUser.track === "statcomp" ? "statcomp" : "hi";
    setSelectedTrack(initialTrack);

    const resolvedTheme = normalizeThemeId(currentTheme ?? currentUser.theme);
    setSelectedTheme(resolvedTheme);
    setInitialTheme(resolvedTheme);
    setSelectedLayout(normalizeBoardLayout(currentUser.board_layout));

    if (initialEnrollments.length > 0) {
      const activeIds = new Set(activeCourses.map((c) => c.id));
      const map = new Map<string, string | null>();
      for (const e of initialEnrollments) {
        if (activeIds.has(e.course_id)) {
          map.set(e.course_id, e.section_label ?? null);
        }
      }
      if (map.size === 0) {
        for (const c of activeCourses) {
          if (c.track === initialTrack || c.track === "both") {
            map.set(c.id, null);
          }
        }
      }
      setSelectedMap(map);

      const hasOtherTrack = Array.from(map.keys()).some((courseId) => {
        const course = activeCourses.find((c) => c.id === courseId);
        return (
          course && course.track !== initialTrack && course.track !== "both"
        );
      });
      setShowOtherCourses(hasOtherTrack);
    } else {
      const map = new Map<string, string | null>();
      for (const c of activeCourses) {
        if (c.track === initialTrack || c.track === "both") {
          map.set(c.id, null);
        }
      }
      setSelectedMap(map);
      setShowOtherCourses(false);
    }
  }, [open, currentUser, currentTheme, initialEnrollments, activeCourses]);

  const statcompDefaults = activeCourses.filter(
    (c) => c.track === "statcomp" || c.track === "both"
  );
  const hiDefaults = activeCourses.filter(
    (c) => c.track === "hi" || c.track === "both"
  );

  const primaryCourses = activeCourses.filter(
    (c) => c.track === selectedTrack || c.track === "both"
  );
  const otherCourses = activeCourses.filter(
    (c) => c.track !== selectedTrack && c.track !== "both"
  );

  const previewCourses = activeCourses.filter((c) => selectedMap.has(c.id));

  const handleSelectTrack = (nextTrack: Exclude<Track, "both">) => {
    setSelectedTrack(nextTrack);
    setSelectedMap((prev) => {
      const next = buildDefaultSelectionForTrack(nextTrack);
      for (const courseId of next.keys()) {
        if (prev.has(courseId)) {
          next.set(courseId, prev.get(courseId) ?? null);
        }
      }
      return next;
    });
  };

  const toggleCourse = (courseId: string) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.set(courseId, null);
      return next;
    });
  };

  const setCourseSection = (courseId: string, value: string | null) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (!next.has(courseId)) return prev;
      next.set(courseId, value);
      return next;
    });
  };

  const handleSave = async () => {
    const cleanedName = firstName.trim();
    if (!cleanedName) {
      setErrorMsg("Please enter what CS2DO should call you.");
      setDirection(-1);
      setStep(1);
      return;
    }
    if (selectedMap.size === 0) {
      setErrorMsg("Select at least one subject for your board.");
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    const activeIds = new Set(activeCourses.map((c) => c.id));
    const enrollments: UserCourseEnrollment[] = Array.from(
      selectedMap.entries()
    )
      .filter(([course_id]) => activeIds.has(course_id))
      .map(([course_id, section_label]) => ({
        course_id,
        section_label: section_label?.trim() || null,
      }));

    if (enrollments.length === 0) {
      setErrorMsg("Select at least one subject for your board.");
      setSaving(false);
      return;
    }

    const res = await onSave({
      semester_id: semester.id,
      first_name: cleanedName,
      track: selectedTrack,
      theme: selectedTheme,
      board_layout:
        selectedLayout === normalizeBoardLayout(currentUser?.board_layout)
          ? undefined
          : selectedLayout,
      enrollments,
    });
    setSaving(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "Unable to save your subjects.");
      return;
    }
    onClose();
  };

  const renderCourseRow = (course: Course) => {
    const checked = selectedMap.has(course.id);
    const sectionValue = selectedMap.get(course.id) ?? null;
    const token = COLOR_TOKEN_STYLES[course.color_token];
    const presetMatch =
      sectionValue === null || sectionValue === ""
        ? "All"
        : sectionValue === "Lab 1A"
        ? "Lab 1A"
        : sectionValue === "Lab 1B"
        ? "Lab 1B"
        : "Custom";

    return (
      <div
        key={course.id}
        className={`rounded-[4px] border p-3 transition-colors ${
          checked
            ? "border-accent/50 bg-accent-tint"
            : "border-hairline bg-subtle"
        }`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleCourse(course.id)}
              className="mt-1 h-4 w-4 rounded-[2px] border-hairline accent-[var(--cs2do-maroon)]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-[4px] border px-2 py-0.5 font-mono-tabular text-xs font-medium ${token.badge}`}
                >
                  {course.code}
                </span>
                {course.track === "both" && (
                  <span className="rounded-[4px] border border-hairline bg-rail px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
                    Shared
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-ink">
                {course.title}
              </p>
            </div>
          </label>

          {checked && (
            <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
              <span className="text-[11px] font-medium text-ink-muted">
                Section:
              </span>
              <LedgerSelect
                ariaLabel={`Section for ${course.code}`}
                size="sm"
                className="w-24"
                menuMinWidth={112}
                value={presetMatch}
                onChange={(val) => {
                  if (val === "All") setCourseSection(course.id, null);
                  else if (val === "Custom") setCourseSection(course.id, "Lab ");
                  else setCourseSection(course.id, val);
                }}
                options={SECTION_PRESETS.map((p) => ({ value: p, label: p }))}
              />

              {presetMatch === "Custom" && (
                <input
                  type="text"
                  value={sectionValue ?? ""}
                  onChange={(e) =>
                    setCourseSection(course.id, e.target.value)
                  }
                  placeholder="e.g. Lab 2A"
                  className="w-24 rounded-[4px] border border-hairline bg-surface-solid px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none"
                />
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {open && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overscroll-none p-4">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="fixed inset-0 touch-none bg-[var(--cs2do-backdrop)]"
            aria-hidden="true"
          />

          <m.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            aria-label="Personalize your CS2DO board"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98, transition: POPUP_EXIT }}
            transition={{ type: "spring", stiffness: 440, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[calc(var(--cs2do-vh)*0.9)] w-full max-w-xl flex-col overflow-hidden rounded-[6px] border border-hairline bg-surface-solid"
          >
            {/* Top bar */}
            <div className="flex touch-none items-center justify-between border-b border-hairline bg-subtle px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-accent-hairline bg-accent-tint text-accent">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono-tabular text-xs font-medium text-ink-muted">
                  {isFirstTime
                    ? `Step ${step} of 3 · ${semester.name}`
                    : `Edit Profile & Subjects · Step ${step} of 3`}
                </span>
              </div>
              {!isFirstTime && (
                <button
                  type="button"
                  onClick={handleCancel}
                  aria-label="Close setup"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Progress bar, also a shortcut between steps */}
            <div
              aria-label="Setup progress"
              className="grid shrink-0 grid-cols-3 gap-1.5 px-6 pt-3.5"
            >
              {SETUP_STEPS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (id !== step) goToStep(id);
                  }}
                  aria-label={`Step ${id}: ${label}`}
                  aria-current={id === step ? "step" : undefined}
                  className="group py-1 text-left focus:outline-none"
                >
                  <span
                    className={`block h-1.5 w-full rounded-full transition-colors ${
                      id < step
                        ? "bg-forest"
                        : id === step
                        ? "bg-accent"
                        : "bg-hairline-strong/60 group-hover:bg-hairline-strong"
                    }`}
                  />
                  <span
                    className={`mt-1.5 block text-[11px] font-medium transition-colors ${
                      id === step
                        ? "text-ink"
                        : "text-ink-muted group-hover:text-ink"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              ))}
            </div>

            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto overscroll-contain px-6 py-5"
            >
              <AnimatePresence
                mode="wait"
                initial={false}
                onExitComplete={() => scrollRef.current?.scrollTo({ top: 0 })}
              >
                {step === 1 ? (
                  <m.div
                    key="step-1"
                    initial={{ opacity: 0, x: direction * 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -10 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-5"
                  >
                    <div>
                      <h2 className="font-serif-display text-2xl font-semibold tracking-tight text-ink">
                        Hi, {firstName.trim() || "there"}
                      </h2>
                      <p className="mt-1 text-sm text-ink-muted">
                        {isFirstTime
                          ? "Personalize your board so you only see deadlines for your enrolled subjects."
                          : "Update your name, track, board look, or subjects anytime."}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="onboarding-first-name"
                        className="block text-xs font-medium text-ink"
                      >
                        What should CS2DO call you?
                      </label>
                      <input
                        id="onboarding-first-name"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="First name or nickname"
                        className="mt-1.5 w-full rounded-[4px] border border-hairline bg-surface-solid px-3.5 py-2 text-sm font-medium text-ink focus:border-accent focus:outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium text-ink">
                        Which BSCS track are you in?
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {(
                          [
                            {
                              id: "statcomp" as const,
                              title: "Statistical Computing",
                              list: statcompDefaults,
                            },
                            {
                              id: "hi" as const,
                              title: "Health Informatics",
                              list: hiDefaults,
                            },
                          ] as const
                        ).map((item) => {
                          const active = selectedTrack === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleSelectTrack(item.id)}
                              className={`rounded-[4px] border p-4 text-left transition-colors ${
                                active
                                  ? "border-accent bg-accent-tint"
                                  : "border-hairline bg-subtle hover:bg-hover"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-ink">
                                  {item.title}
                                </span>
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                    active
                                      ? "border-accent bg-accent text-on-accent"
                                      : "border-hairline-strong bg-surface-solid"
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                </span>
                              </div>
                              <p className="mt-1.5 font-mono-tabular text-[11px] leading-relaxed text-ink-muted">
                                {item.list.map((c) => c.code).join(" · ")}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                  </m.div>
                ) : step === 2 ? (
                  <m.div
                    key="step-2"
                    initial={{ opacity: 0, x: direction * 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -10 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div>
                      <h2 className="font-serif-display text-xl font-semibold text-ink">
                        How should your board look?
                      </h2>
                      <p className="mt-1 text-xs text-ink-muted">
                        Pick a layout and a theme. The preview updates as you
                        choose.
                      </p>
                    </div>

                    <div className="space-y-5">
                      {/* Stays in view while choosing, if the screen is tall enough */}
                      <div className="z-10 -mt-2 mb-3 bg-surface-solid py-2 max-sm:[@media(min-height:640px)]:sticky max-sm:[@media(min-height:640px)]:-top-5 sm:[@media(min-height:860px)]:sticky sm:[@media(min-height:860px)]:-top-5">
                        <BoardPreview
                          layout={selectedLayout}
                          firstName={firstName.trim() || "there"}
                          courses={previewCourses}
                        />
                      </div>

                      <div className="space-y-2">
                        <h3
                          id="setup-layout-label"
                          className="text-[13px] font-semibold text-ink"
                        >
                          Layout
                        </h3>
                        <div
                          role="group"
                          aria-labelledby="setup-layout-label"
                          className="grid grid-cols-2 gap-2.5"
                        >
                          {LAYOUT_OPTIONS.map((option) => {
                            const active = selectedLayout === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setSelectedLayout(option.id)}
                                className={`rounded-[4px] border p-3 text-left transition-colors active:scale-[0.99] ${
                                  active
                                    ? "border-accent bg-accent-tint"
                                    : "border-hairline bg-subtle hover:bg-hover"
                                }`}
                              >
                                <span className="flex items-center justify-between gap-1.5">
                                  <span className="text-[13px] font-semibold text-ink">
                                    {option.name}
                                  </span>
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                      active
                                        ? "border-accent bg-accent text-on-accent"
                                        : "border-hairline-strong bg-surface-solid"
                                    }`}
                                  >
                                    {active && <Check className="h-2.5 w-2.5" />}
                                  </span>
                                </span>
                                <span className="mt-1 block text-[11px] leading-snug text-ink-muted">
                                  {option.description}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3
                          id="setup-theme-label"
                          className="text-[13px] font-semibold text-ink"
                        >
                          Theme
                        </h3>
                        <div
                          role="group"
                          aria-labelledby="setup-theme-label"
                          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                        >
                          {CS2DO_THEMES.map((theme) => {
                            const active = selectedTheme === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                aria-pressed={active}
                                title={theme.description}
                                onClick={() => {
                                  setSelectedTheme(theme.id);
                                  applyThemeToDocument(theme.id, false);
                                }}
                                className={`flex items-center justify-between gap-1.5 rounded-[4px] border px-3 py-2.5 text-left transition-colors active:scale-[0.99] ${
                                  active
                                    ? "border-accent bg-accent-tint"
                                    : "border-hairline bg-subtle hover:bg-hover"
                                }`}
                              >
                                <span className="truncate text-[13px] font-semibold text-ink">
                                  {theme.name}
                                </span>
                                <span
                                  className="flex shrink-0 items-center gap-1"
                                  aria-hidden="true"
                                >
                                  {[
                                    theme.swatches.canvas,
                                    theme.swatches.primary,
                                    theme.swatches.accent,
                                  ].map((color) => (
                                    <span
                                      key={color}
                                      className="h-3 w-3 rounded-full border border-hairline-strong"
                                      style={{ backgroundColor: color }}
                                    />
                                  ))}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </m.div>
                ) : (
                  <m.div
                    key="step-3"
                    initial={{ opacity: 0, x: direction * 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -10 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div>
                      <h2 className="font-serif-display text-xl font-semibold text-ink">
                        Confirm your subjects ({selectedMap.size} selected)
                      </h2>
                      <p className="mt-1 text-xs text-ink-muted">
                        Uncheck any subject you aren&apos;t taking this sem. You
                        can optionally pick your lab section (e.g. Lab 1A / 1B)
                        — lecture and untagged deadlines always stay visible.
                      </p>
                    </div>

                    <div className="space-y-2">
                      {primaryCourses.map(renderCourseRow)}
                    </div>

                    {otherCourses.length > 0 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setShowOtherCourses((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                        >
                          {showOtherCourses ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          <span>
                            Other subjects offered this sem (
                            {otherCourses.length} from{" "}
                            {selectedTrack === "hi"
                              ? "Statistical Computing"
                              : "Health Informatics"}
                            )
                          </span>
                        </button>

                        {showOtherCourses && (
                          <div className="mt-2.5 space-y-2">
                            {otherCourses.map(renderCourseRow)}
                          </div>
                        )}
                      </div>
                    )}
                  </m.div>
                )}
              </AnimatePresence>

              {errorMsg && (
                <div className="mt-4 rounded-[4px] border border-accent-hairline bg-accent-tint px-3 py-2 text-xs font-medium text-accent">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-hairline bg-subtle px-6 py-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface-solid px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
              ) : isFirstTime ? (
                <span />
              ) : (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="text-xs font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  Cancel
                </button>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => goToStep((step + 1) as SetupStep)}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98]"
                >
                  <span>Continue</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  <span>{saving ? "Saving..." : "Save & open board"}</span>
                </button>
              )}
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
