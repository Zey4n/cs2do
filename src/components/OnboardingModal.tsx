"use client";

import { useEffect, useMemo, useState } from "react";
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
import { LedgerSelect } from "@/components/LedgerSelect";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  CS2DO_THEMES,
  DEFAULT_THEME_ID,
  applyThemeToDocument,
  normalizeThemeId,
  readStoredTheme,
} from "@/lib/constants/themes";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { getGreetingFirstName } from "@/lib/filters";
import type {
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
  initialEnrollments: UserCourseEnrollment[];
  onClose: () => void;
  onSave: (
    input: SaveOnboardingInput
  ) => Promise<{ ok: boolean; error?: string }>;
}

const SECTION_PRESETS = ["All", "Lab 1A", "Lab 1B", "Custom"] as const;

export function OnboardingModal({
  open,
  isFirstTime,
  semester,
  courses,
  currentUser,
  initialEnrollments,
  onClose,
  onSave,
}: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState("");
  const [selectedTrack, setSelectedTrack] = useState<Exclude<Track, "both">>(
    "hi"
  );
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [initialTheme, setInitialTheme] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [selectedMap, setSelectedMap] = useState<Map<string, string | null>>(
    new Map()
  );
  const [showOtherCourses, setShowOtherCourses] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useBodyScrollLock(Boolean(open && currentUser));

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

  useEffect(() => {
    if (!open || !currentUser) return;
    setStep(1);
    setErrorMsg(null);
    setFirstName(getGreetingFirstName(currentUser));

    const initialTrack: Exclude<Track, "both"> =
      currentUser.track === "statcomp" ? "statcomp" : "hi";
    setSelectedTrack(initialTrack);

    const resolvedTheme = normalizeThemeId(
      currentUser.theme ?? readStoredTheme()
    );
    setSelectedTheme(resolvedTheme);
    setInitialTheme(resolvedTheme);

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
  }, [open, currentUser, initialEnrollments, activeCourses]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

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

  const handleCancel = () => {
    applyThemeToDocument(initialTheme, false);
    onClose();
  };

  const handleSave = async () => {
    const cleanedName = firstName.trim();
    if (!cleanedName) {
      setErrorMsg("Please enter what CS2DO should call you.");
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
            ? "border-[#7B1113]/50 bg-[#FDF1F1]/40"
            : "border-[#E1DDD3] bg-[#FFFFFF]"
        }`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleCourse(course.id)}
              className="mt-1 h-4 w-4 rounded-[2px] border-[#E1DDD3] accent-[#7B1113]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-[4px] border px-2 py-0.5 font-mono-tabular text-xs font-medium ${token.badge}`}
                >
                  {course.code}
                </span>
                {course.track === "both" && (
                  <span className="rounded-[4px] border border-[#E1DDD3] bg-[#EFECE4] px-1.5 py-0.5 text-[11px] font-medium text-[#5A626A]">
                    Shared
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-[#171B1F]">
                {course.title}
              </p>
            </div>
          </label>

          {checked && (
            <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
              <span className="text-[11px] font-medium text-[#5A626A]">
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
                  className="w-24 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2 py-1 text-xs text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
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
            onClick={handleCancel}
            className="fixed inset-0 touch-none bg-ink/35"
            aria-hidden="true"
          />

          <m.div
            role="dialog"
            aria-modal="true"
            aria-label="Personalize your CS2DO board"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 440, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[calc(var(--cs2do-vh)*0.9)] w-full max-w-xl flex-col overflow-hidden rounded-[6px] border border-hairline bg-surface"
          >
            {/* Top bar */}
            <div className="flex touch-none items-center justify-between border-b border-hairline bg-subtle px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-accent-hairline bg-accent-tint text-accent">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono-tabular text-xs font-medium text-ink-muted">
                  {isFirstTime
                    ? `Step ${step} of 2 · ${semester.name}`
                    : `Edit Profile & Subjects · Step ${step} of 2`}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                aria-label="Close setup"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
              <AnimatePresence mode="wait" initial={false}>
                {step === 1 ? (
                  <m.div
                    key="step-1"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-5"
                  >
                    <div>
                      <h2 className="font-serif-display text-2xl font-semibold tracking-tight text-[#171B1F]">
                        Hi, {firstName.trim() || "there"}
                      </h2>
                      <p className="mt-1 text-sm text-[#5A626A]">
                        {isFirstTime
                          ? "Personalize your block ledger so you only see deadlines for your enrolled subjects."
                          : "Update your display name, BSCS track, theme, or enrolled subjects anytime."}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="onboarding-first-name"
                        className="block text-xs font-medium text-[#171B1F]"
                      >
                        What should CS2DO call you?
                      </label>
                      <input
                        id="onboarding-first-name"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="First name or nickname"
                        className="mt-1.5 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3.5 py-2 text-sm font-medium text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#171B1F]">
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
                                  ? "border-[#7B1113] bg-[#FDF1F1]/50"
                                  : "border-[#E1DDD3] bg-[#F8F6F1] hover:bg-[#F3F0E8]"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-[#171B1F]">
                                  {item.title}
                                </span>
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                    active
                                      ? "border-[#7B1113] bg-[#7B1113] text-[#FFFFFF]"
                                      : "border-[#CFC9BC] bg-[#FFFFFF]"
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                </span>
                              </div>
                              <p className="mt-1.5 font-mono-tabular text-[11px] leading-relaxed text-[#5A626A]">
                                {item.list.map((c) => c.code).join(" · ")}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#171B1F]">
                        Choose your theme
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {CS2DO_THEMES.map((theme) => {
                          const active = selectedTheme === theme.id;
                          return (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() => {
                                setSelectedTheme(theme.id);
                                applyThemeToDocument(theme.id, false);
                              }}
                              className={`rounded-[4px] border p-3.5 text-left transition-colors ${
                                active
                                  ? "border-[#7B1113] bg-[#FDF1F1]/50"
                                  : "border-[#E1DDD3] bg-[#F8F6F1] hover:bg-[#F3F0E8]"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-[#171B1F]">
                                  {theme.name}
                                </span>
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                    active
                                      ? "border-[#7B1113] bg-[#7B1113] text-[#FFFFFF]"
                                      : "border-[#CFC9BC] bg-[#FFFFFF]"
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                </span>
                              </div>
                              <div className="mt-2 flex items-center gap-1.5">
                                <span
                                  className="h-3.5 w-3.5 rounded-full border border-[#171B1F]/15"
                                  style={{ backgroundColor: theme.swatches.canvas }}
                                  aria-hidden="true"
                                />
                                <span
                                  className="h-3.5 w-3.5 rounded-full border border-[#171B1F]/15"
                                  style={{ backgroundColor: theme.swatches.primary }}
                                  aria-hidden="true"
                                />
                                <span
                                  className="h-3.5 w-3.5 rounded-full border border-[#171B1F]/15"
                                  style={{ backgroundColor: theme.swatches.accent }}
                                  aria-hidden="true"
                                />
                              </div>
                              <p className="mt-1.5 text-[11px] leading-relaxed text-[#5A626A]">
                                {theme.description}
                              </p>
                            </button>
                          );
                        })}

                        <div
                          aria-disabled="true"
                          className="rounded-[4px] border border-dashed border-[#D6D0C4] bg-[#FAF8F4] p-3.5 text-left"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-[#5A626A]">
                              More themes
                            </span>
                            <span className="rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-tabular text-[10px] font-medium text-[#78746C]">
                              Coming soon
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-1.5 opacity-45">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#171B1F]/15 bg-[#171B1F]"
                              aria-hidden="true"
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#171B1F]/15 bg-[#3B5B6B]"
                              aria-hidden="true"
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#171B1F]/15 bg-[#5F7A61]"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-[#78746C]">
                            Dark mode &amp; new styles are on the way.
                          </p>
                        </div>
                      </div>
                    </div>
                  </m.div>
                ) : (
                  <m.div
                    key="step-2"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div>
                      <h2 className="font-serif-display text-xl font-semibold text-[#171B1F]">
                        Confirm your subjects ({selectedMap.size} selected)
                      </h2>
                      <p className="mt-1 text-xs text-[#5A626A]">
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
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B1113] hover:underline"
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
                <div className="mt-4 rounded-[4px] border border-[#E8CDCC] bg-[#FDF1F1] px-3 py-2 text-xs font-medium text-[#7B1113]">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-hairline bg-subtle px-6 py-4">
              {step === 1 ? (
                <>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="text-xs font-medium text-ink-muted transition-colors hover:text-ink"
                  >
                    {isFirstTime ? "Skip for now" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!firstName.trim()) {
                        setErrorMsg("Please enter what CS2DO should call you.");
                        return;
                      }
                      setErrorMsg(null);
                      setStep(2);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-accent-hover active:scale-[0.98]"
                  >
                    <span>Continue</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setStep(1);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    <span>{saving ? "Saving..." : "Save & open board"}</span>
                  </button>
                </>
              )}
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
