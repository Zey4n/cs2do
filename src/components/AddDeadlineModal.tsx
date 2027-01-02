"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  EyeOff,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  LedgerSelect,
  type LedgerSelectOption,
} from "@/components/LedgerSelect";
import { TimePicker, type TimePreset } from "@/components/TimePicker";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import { useBackToClose } from "@/lib/hooks/useBackToClose";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useDialog } from "@/lib/hooks/useDialog";
import {
  PRESTIGE_AUTO_APPROVE_THRESHOLD,
  formatDeadlineDateSummary,
  getManilaDateKey,
  isUserTrusted,
} from "@/lib/filters";
import {
  addMinutesToTime24,
  getDurationMinutes,
  shiftManilaDateKey,
  time24ToMinutes,
} from "@/lib/time-utils";
import { POPUP_EXIT } from "@/lib/motion";
import type {
  Course,
  CreateDeadlineInput,
  DeadlineCategory,
  PublicDeadline,
  Track,
  UserProfile,
} from "@/types/cs2do";

interface AddDeadlineModalProps {
  open: boolean;
  semesterId: string;
  courses: Course[];
  enrolledCourseIds?: Set<string>;
  existingDeadlines: PublicDeadline[];
  currentUser: UserProfile | null;
  editingDeadline?: PublicDeadline | null;
  /** Fills a new deadline from an earlier post, e.g. to fix a rejected one. */
  draftFrom?: PublicDeadline | null;
  /** The editor is the hidden author, so their name must not be recorded. */
  keepEditAnonymous?: boolean;
  onClose: () => void;
  onSubmit: (
    input: CreateDeadlineInput,
    editingId?: string
  ) => Promise<{ ok: boolean; error?: string; status?: string }>;
}

type ClassKind = "lec" | "lab";
type WizardStep = 1 | 2 | 3 | 4;

const STEP_ORDER: WizardStep[] = [1, 2, 3, 4];

const DEADLINE_TIME_PRESETS: TimePreset[] = [
  { value: "23:59", label: "11:59 PM" },
  { value: "17:00", label: "5:00 PM" },
  { value: "12:00", label: "12:00 PM" },
  { value: "08:00", label: "8:00 AM" },
];

const EXAM_START_PRESETS: TimePreset[] = [
  { value: "07:00", label: "7:00 AM" },
  { value: "09:00", label: "9:00 AM" },
  { value: "13:00", label: "1:00 PM" },
  { value: "15:00", label: "3:00 PM" },
  { value: "17:00", label: "5:00 PM" },
];

const EXAM_DURATION_PRESETS: Array<{ mins: number; label: string }> = [
  { mins: 60, label: "1 hr" },
  { mins: 90, label: "1.5 hrs" },
  { mins: 120, label: "2 hrs" },
  { mins: 180, label: "3 hrs" },
];

const STEP_META: Record<
  WizardStep,
  { shortLabel: string; heading: string; subtitle: string }
> = {
  1: {
    shortLabel: "Subject",
    heading: "Subject & class type",
    subtitle: "Pick the course this requirement belongs to.",
  },
  2: {
    shortLabel: "Details",
    heading: "Category & title",
    subtitle: "Choose whether this is a deadline or an exam and name it clearly.",
  },
  3: {
    shortLabel: "Schedule",
    heading: "Date & time",
    subtitle: "Set when it is due (Philippine Standard Time).",
  },
  4: {
    shortLabel: "Finish",
    heading: "Optional details",
    subtitle: "Add a section or post anonymously before publishing.",
  },
};

function isoToLocalDateInput(iso: string | null | undefined): string {
  if (!iso) return getManilaDateKey(new Date());
  return getManilaDateKey(iso);
}

function isoToLocalTimeInput(
  iso: string | null | undefined,
  fallback: string
): string {
  if (!iso || iso.length < 16) return fallback;
  return iso.slice(11, 16);
}

function parseSectionLabel(raw: string | null | undefined): {
  kind: ClassKind;
  section: string;
} {
  if (!raw || !raw.trim()) return { kind: "lec", section: "" };
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (lower === "lab") return { kind: "lab", section: "" };
  if (lower.startsWith("lab ")) {
    return { kind: "lab", section: trimmed.slice(4).trim() };
  }
  if (lower === "lec" || lower === "lecture") {
    return { kind: "lec", section: "" };
  }
  if (lower.startsWith("lec ")) {
    return { kind: "lec", section: trimmed.slice(4).trim() };
  }
  return { kind: "lab", section: trimmed };
}

function composeSectionLabel(kind: ClassKind, rawSection: string): string {
  const cleaned = rawSection
    .trim()
    .replace(/^(lab|lec|lecture)\s+/i, "")
    .trim();
  const prefix = kind === "lab" ? "Lab" : "Lec";
  return cleaned ? `${prefix} ${cleaned}` : prefix;
}

export function AddDeadlineModal({
  open,
  semesterId,
  courses,
  enrolledCourseIds,
  existingDeadlines,
  currentUser,
  editingDeadline,
  draftFrom,
  keepEditAnonymous = false,
  onClose,
  onSubmit,
}: AddDeadlineModalProps) {
  const source = editingDeadline ?? draftFrom ?? null;
  const selectableCourses = useMemo(
    () =>
      courses.filter(
        (c) => c.is_active || c.id === editingDeadline?.course_id
      ),
    [courses, editingDeadline?.course_id]
  );

  const [step, setStep] = useState<WizardStep>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [courseId, setCourseId] = useState<string>(
    selectableCourses[0]?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DeadlineCategory>("task");
  const [classKind, setClassKind] = useState<ClassKind>("lec");
  const [sectionText, setSectionText] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("23:59");
  const [endTime, setEndTime] = useState("19:00");
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const initializedSessionRef = useRef<string | null>(null);
  const [formReady, setFormReady] = useState(false);

  useEffect(() => {
    if (!open) {
      initializedSessionRef.current = null;
      setFormReady(false);
      return;
    }
    const sessionKey = editingDeadline
      ? editingDeadline.id
      : `new:${draftFrom?.id ?? ""}`;
    if (initializedSessionRef.current === sessionKey) return;
    initializedSessionRef.current = sessionKey;

    setFormReady(true);
    setStep(1);
    setDirection(1);
    setErrorMsg(null);
    if (source) {
      const nextCat =
        source.category === "activity"
          ? "task"
          : source.category === "suspension"
          ? "academic"
          : source.category;
      const parsedSection = parseSectionLabel(source.section_label);
      const courseIsSelectable =
        source.course_id === null ||
        selectableCourses.some((c) => c.id === source.course_id);

      setCourseId(
        courseIsSelectable
          ? source.course_id ?? "campus"
          : selectableCourses[0]?.id ?? ""
      );
      setTitle(source.title);
      setCategory(nextCat);
      setClassKind(parsedSection.kind);
      setSectionText(parsedSection.section);
      setStartDate(isoToLocalDateInput(source.start_at));
      setStartTime(
        isoToLocalTimeInput(
          source.start_at,
          nextCat === "exam" ? "17:00" : "23:59"
        )
      );
      setEndTime(isoToLocalTimeInput(source.end_at, "19:00"));
      setDescription(source.description ?? "");
      setIsAnonymous(
        editingDeadline ? keepEditAnonymous : source.is_anonymous
      );
    } else {
      const first = selectableCourses[0];
      setCourseId(first?.id ?? "");
      setTitle("");
      setCategory("task");
      setClassKind("lec");
      setSectionText("");
      setStartDate(getManilaDateKey(new Date()));
      setStartTime("23:59");
      setEndTime("19:00");
      setDescription("");
      setIsAnonymous(false);
    }
  }, [
    open,
    editingDeadline,
    draftFrom,
    source,
    keepEditAnonymous,
    selectableCourses,
  ]);

  const handleCourseChange = (nextId: string) => {
    setCourseId(nextId);
    setErrorMsg(null);
    if (nextId === "campus") {
      if (category === "task" || category === "exam") {
        setCategory("academic");
      }
      return;
    }
    if (category === "academic" || category === "holiday") {
      setCategory("task");
      setStartTime("23:59");
    }
  };

  const handleCategoryChange = (nextCat: DeadlineCategory) => {
    setCategory(nextCat);
    setErrorMsg(null);
    if (nextCat === "exam" && startTime === "23:59") {
      setStartTime("17:00");
      setEndTime("19:00");
    } else if (nextCat === "task" && startTime === "17:00" && !editingDeadline) {
      setStartTime("23:59");
    }
  };

  const handleStartTimeChange = (nextStart: string) => {
    setStartTime(nextStart);
    setErrorMsg(null);
    if (isExam && time24ToMinutes(endTime) <= time24ToMinutes(nextStart)) {
      setEndTime(addMinutesToTime24(nextStart, 120));
    }
  };

  const duplicateHints = useMemo(() => {
    const resolvedCourseId = courseId === "campus" ? null : courseId;
    return existingDeadlines
      .filter(
        (d) => d.course_id === resolvedCourseId && d.id !== editingDeadline?.id
      )
      .slice(0, 2);
  }, [courseId, existingDeadlines, editingDeadline]);

  const trusted = isUserTrusted(currentUser);
  const isCampus = courseId === "campus";
  const isExam = category === "exam";
  const isCalendarEvent = category === "academic" || category === "holiday";
  const showNotes = isExam || Boolean(source && description.trim());

  const selectedCourse = useMemo(
    () => (isCampus ? null : courses.find((c) => c.id === courseId) ?? null),
    [isCampus, courses, courseId]
  );

  const resolvedTrack: Track = selectedCourse?.track ?? "both";

  const subjectOptions: LedgerSelectOption[] = useMemo(() => {
    const mapCourse = (c: Course, group?: string): LedgerSelectOption => ({
      value: c.id,
      label: `${c.code}: ${c.title}${c.is_active ? "" : " (Archived)"}`,
      code: c.code,
      sublabel: `${c.title}${c.is_active ? "" : " (Archived)"}`,
      dotClassName: COLOR_TOKEN_STYLES[c.color_token].dot,
      group,
    });

    const opts: LedgerSelectOption[] = [];
    if (enrolledCourseIds && enrolledCourseIds.size > 0) {
      selectableCourses
        .filter((c) => enrolledCourseIds.has(c.id))
        .forEach((c) => opts.push(mapCourse(c, "My subjects")));
      selectableCourses
        .filter((c) => !enrolledCourseIds.has(c.id))
        .forEach((c) => opts.push(mapCourse(c, "Other BSCS subjects")));
    } else {
      selectableCourses.forEach((c) => opts.push(mapCourse(c)));
    }

    if (editingDeadline && editingDeadline.course_id === null) {
      opts.push({
        value: "campus",
        label: "UPM Academic Calendar",
        code: "UPM",
        sublabel: "Academic Calendar",
        dotClassName: "bg-forest",
        group:
          enrolledCourseIds && enrolledCourseIds.size > 0
            ? "Campus"
            : undefined,
      });
    }

    return opts;
  }, [selectableCourses, enrolledCourseIds, editingDeadline]);

  const categoryOptions: LedgerSelectOption[] = useMemo(() => {
    const opts: LedgerSelectOption[] = [
      { value: "task", label: "Deadline" },
      { value: "exam", label: "Exam", dotClassName: "bg-accent" },
    ];
    if (
      editingDeadline?.category === "academic" ||
      editingDeadline?.category === "suspension"
    ) {
      opts.push({
        value: "academic",
        label: "UPM Calendar",
        dotClassName: "bg-forest",
      });
    } else if (editingDeadline?.category === "holiday") {
      opts.push({
        value: "holiday",
        label: "Holiday",
        dotClassName: "bg-forest",
      });
    }
    return opts;
  }, [editingDeadline]);

  const previewScheduleSummary = useMemo(() => {
    if (!startDate) return "No date selected";
    const startAtIso = isCalendarEvent
      ? `${startDate}T00:00:00+08:00`
      : `${startDate}T${startTime || "23:59"}:00+08:00`;
    const endAtIso = isExam
      ? `${startDate}T${endTime || "19:00"}:00+08:00`
      : null;
    return formatDeadlineDateSummary({
      date_precision: "exact",
      start_at: startAtIso,
      end_at: endAtIso,
      is_all_day: isCalendarEvent,
      custom_date_text: null,
    });
  }, [startDate, startTime, endTime, isExam, isCalendarEvent]);

  const validateStep = (targetStep: WizardStep): string | null => {
    if (targetStep === 1) {
      if (!courseId) return "Select a subject first.";
      return null;
    }
    if (targetStep === 2) {
      if (title.trim().length < 2) {
        return "Title must be at least 2 characters.";
      }
      return null;
    }
    if (targetStep === 3) {
      if (!startDate) return "Pick a date first.";
      if (isExam && endTime <= startTime) {
        return "Exam end time must be later than start time.";
      }
      return null;
    }
    return null;
  };

  const goToStep = (next: WizardStep) => {
    setErrorMsg(null);
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleNextStep = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    if (step < 4) {
      goToStep((step + 1) as WizardStep);
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      goToStep((step - 1) as WizardStep);
    }
  };

  const handleProgressClick = (target: WizardStep) => {
    if (target === step) return;
    if (target < step || editingDeadline) {
      goToStep(target);
      return;
    }
    for (let s = step; s < target; s++) {
      const err = validateStep(s as WizardStep);
      if (err) {
        setErrorMsg(err);
        if (s !== step) {
          setDirection(1);
          setStep(s as WizardStep);
        }
        return;
      }
    }
    goToStep(target);
  };

  const submitDeadline = async () => {
    if (submitting) return;

    if (!currentUser) {
      setErrorMsg(
        "Sign in with your UP email (or pick a student persona in Demo mode) first."
      );
      return;
    }

    for (const s of [1, 2, 3] as const) {
      const err = validateStep(s);
      if (err) {
        setErrorMsg(err);
        setDirection(-1);
        setStep(s);
        return;
      }
    }

    setErrorMsg(null);
    setSubmitting(true);

    const startAtIso = isCalendarEvent
      ? `${startDate}T00:00:00+08:00`
      : `${startDate}T${startTime || "23:59"}:00+08:00`;

    const endAtIso = isExam
      ? `${startDate}T${endTime || "19:00"}:00+08:00`
      : null;

    const payload: CreateDeadlineInput = {
      semester_id: semesterId,
      course_id: isCampus ? null : courseId,
      title: title.trim(),
      group_label: source?.group_label ?? null,
      section_label: isCampus
        ? null
        : composeSectionLabel(classKind, sectionText),
      description: showNotes ? description.trim() || null : null,
      category,
      track: resolvedTrack,
      date_precision: "exact",
      start_at: startAtIso,
      end_at: endAtIso,
      is_all_day: isCalendarEvent,
      custom_date_text: null,
      reference_url: source?.reference_url ?? null,
      is_anonymous: editingDeadline ? editingDeadline.is_anonymous : isAnonymous,
      edit_anonymously: editingDeadline ? isAnonymous : false,
    };

    const res = await onSubmit(payload, editingDeadline?.id);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "Failed to save deadline.");
      return;
    }
    onClose();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (step < 4) {
      handleNextStep();
      return;
    }

    void submitDeadline();
  };

  const dialogRef = useDialog<HTMLDivElement>(open, onClose);
  // Back steps through the form first, so it never discards what was typed.
  const stepsBack = open && formReady ? step - 1 : 0;
  useBackToClose(stepsBack >= 1, handlePrevStep);
  useBackToClose(stepsBack >= 2, handlePrevStep);
  useBackToClose(stepsBack >= 3, handlePrevStep);
  useBodyScrollLock(open);

  const meta = STEP_META[step];
  const todayKey = getManilaDateKey(new Date());
  const tomorrowKey = shiftManilaDateKey(todayKey, 1);
  const examDurationMins = getDurationMinutes(startTime, endTime);
  const step3Subtitle = isCalendarEvent
    ? "Pick the date for this campus calendar entry (PHT)."
    : isExam
    ? "Set the exam date, start time, and end time (PHT)."
    : "Set the due date and cutoff time (PHT).";
  const categoryBadgeLabel = isExam
    ? "Exam"
    : category === "holiday"
    ? "Holiday"
    : category === "academic"
    ? "UPM Calendar"
    : "Deadline";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overscroll-none p-4">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 touch-none bg-[var(--cs2do-backdrop)]"
            aria-hidden="true"
          />

          <m.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            aria-label={editingDeadline ? "Edit deadline" : "Add deadline"}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98, transition: POPUP_EXIT }}
            transition={{ type: "spring", stiffness: 440, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[calc(var(--cs2do-vh)*0.9)] w-full max-w-lg flex-col overflow-hidden rounded-[6px] border border-hairline bg-surface-solid"
          >
            {/* Header */}
            <div className="flex touch-none items-center justify-between gap-3 border-b border-hairline bg-subtle px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="font-serif-display text-lg font-semibold leading-tight text-ink">
                  {editingDeadline ? "Edit deadline" : "Add deadline"}
                </h2>
                <p className="mt-0.5 font-mono-tabular text-[11px] font-medium text-ink-muted">
                  Step {step} of 4 · {meta.shortLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-hairline bg-surface-solid text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 4-segment progress bar */}
            <div
              aria-label="Form progress"
              className="grid shrink-0 grid-cols-4 gap-1.5 px-5 pt-3.5"
            >
              {STEP_ORDER.map((s) => {
                const isDone = s < step;
                const isCurrent = s === step;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleProgressClick(s)}
                    aria-label={`Step ${s}: ${STEP_META[s].shortLabel}`}
                    aria-current={isCurrent ? "step" : undefined}
                    className="group py-1 focus:outline-none"
                  >
                    <span
                      className={`block h-1.5 w-full rounded-full transition-colors ${
                        isDone
                          ? "bg-forest"
                          : isCurrent
                          ? "bg-accent"
                          : "bg-hairline-strong/60 group-hover:bg-hairline-strong"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
                <AnimatePresence mode="wait" initial={false}>
                  <m.div
                    key={step}
                    initial={{ opacity: 0, x: direction * 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -14 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div>
                      <h3 className="font-serif-display text-[19px] font-semibold leading-snug text-ink">
                        {meta.heading}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {step === 3 ? step3Subtitle : meta.subtitle}
                      </p>
                    </div>

                    {step === 1 && (
                      <>
                        {!currentUser ? (
                          <div className="flex items-start gap-2 rounded-[4px] border border-warning-border bg-warning-bg p-3 text-xs text-warning-ink">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>
                              Sign in with your allowlisted{" "}
                              <code>@up.edu.ph</code> email (or switch Persona
                              in Demo mode) to post.
                            </span>
                          </div>
                        ) : (
                          !trusted && (
                            <div className="flex items-center gap-2 rounded-[4px] border border-warning-border bg-warning-bg px-3 py-2 text-xs font-medium text-warning-ink">
                              <ShieldAlert className="h-4 w-4 shrink-0" />
                              <span>
                                Goes to Moderator approval queue (
                                {currentUser.prestige_score}/
                                {PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige to
                                auto-approve).
                              </span>
                            </div>
                          )
                        )}

                        <div>
                          <label
                            htmlFor="deadline-subject"
                            className="block text-xs font-medium text-ink"
                          >
                            Subject
                          </label>
                          <div className="mt-1">
                            <LedgerSelect
                              id="deadline-subject"
                              ariaLabel="Subject"
                              value={courseId}
                              onChange={handleCourseChange}
                              options={subjectOptions}
                              size="md"
                            />
                          </div>
                        </div>

                        {!isCampus && (
                          <div>
                            <span className="block text-xs font-medium text-ink">
                              Class type
                            </span>
                            <LayoutGroup id="modal-class-type">
                              <div className="mt-1 grid grid-cols-2 rounded-[4px] border border-hairline bg-rail p-0.5">
                                {(["lec", "lab"] as const).map((kind) => {
                                  const active = classKind === kind;
                                  return (
                                    <button
                                      key={kind}
                                      type="button"
                                      onClick={() => setClassKind(kind)}
                                      className={`relative rounded-[2px] py-2 font-mono-tabular text-xs font-medium uppercase transition-colors ${
                                        active
                                          ? "text-on-accent"
                                          : "text-ink-muted hover:text-ink"
                                      }`}
                                    >
                                      {active && (
                                        <m.span
                                          layoutId="modal-class-type-pill"
                                          className="pointer-events-none absolute inset-0 rounded-[2px] bg-accent"
                                          transition={{
                                            type: "spring",
                                            stiffness: 460,
                                            damping: 36,
                                          }}
                                        />
                                      )}
                                      <span className="relative z-10">
                                        {kind}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </LayoutGroup>
                          </div>
                        )}
                      </>
                    )}

                    {step === 2 && (
                      <>
                        <div>
                          <label
                            htmlFor="deadline-category"
                            className="block text-xs font-medium text-ink"
                          >
                            Category
                          </label>
                          <div className="mt-1">
                            <LedgerSelect
                              id="deadline-category"
                              ariaLabel="Category"
                              value={category}
                              onChange={(val) =>
                                handleCategoryChange(val as DeadlineCategory)
                              }
                              options={categoryOptions}
                              size="md"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="deadline-title"
                            className="block text-xs font-medium text-ink"
                          >
                            Title *
                          </label>
                          <input
                            id="deadline-title"
                            type="text"
                            autoFocus
                            value={title}
                            onChange={(e) => {
                              setTitle(e.target.value);
                              if (errorMsg) setErrorMsg(null);
                            }}
                            placeholder="e.g., MP1 Submission, First Long Exam"
                            className="mt-1 w-full rounded-[4px] border border-hairline bg-surface-solid px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                          />
                          {duplicateHints.length > 0 && !editingDeadline && (
                            <p className="mt-1.5 text-[11px] text-ink-muted">
                              Existing:{" "}
                              {duplicateHints
                                .map(
                                  (d) =>
                                    `${d.title} (${formatDeadlineDateSummary(d)})`
                                )
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    {step === 3 && (
                      <div className="space-y-4 rounded-[4px] border border-hairline bg-subtle p-3.5">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor="deadline-date"
                              className="block text-xs font-medium text-ink-muted"
                            >
                              Date (PHT)
                            </label>
                            <div className="flex items-center gap-1.5">
                              {[
                                { key: todayKey, label: "Today" },
                                { key: tomorrowKey, label: "Tomorrow" },
                              ].map((chip) => {
                                const active = startDate === chip.key;
                                return (
                                  <button
                                    key={chip.label}
                                    type="button"
                                    onClick={() => {
                                      setStartDate(chip.key);
                                      if (errorMsg) setErrorMsg(null);
                                    }}
                                    className={`rounded-full border px-2.5 py-0.5 font-mono-tabular text-[11px] font-medium transition-colors active:scale-[0.97] ${
                                      active
                                        ? "border-forest bg-forest text-on-forest"
                                        : "border-hairline bg-surface-solid text-ink-muted hover:border-hairline-strong hover:bg-hover hover:text-ink"
                                    }`}
                                  >
                                    {chip.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <input
                            id="deadline-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => {
                              setStartDate(e.target.value);
                              if (errorMsg) setErrorMsg(null);
                            }}
                            className="mt-1.5 w-full rounded-[4px] border border-hairline bg-surface-solid px-3 py-2 font-mono-tabular text-sm text-ink focus:border-accent focus:outline-none"
                          />
                        </div>

                        {!isCalendarEvent && (
                          <div className="space-y-4 border-t border-hairline pt-3.5">
                            <TimePicker
                              idPrefix="deadline-start-time"
                              label={isExam ? "Start time" : "Due time"}
                              value={startTime}
                              onChange={handleStartTimeChange}
                              presets={
                                isExam
                                  ? EXAM_START_PRESETS
                                  : DEADLINE_TIME_PRESETS
                              }
                            />

                            {isExam && (
                              <div className="border-t border-hairline pt-3.5">
                                <TimePicker
                                  idPrefix="deadline-end-time"
                                  label="End time"
                                  value={endTime}
                                  onChange={(nextEnd) => {
                                    setEndTime(nextEnd);
                                    if (errorMsg) setErrorMsg(null);
                                  }}
                                  headerRight={
                                    <div className="flex flex-wrap items-center gap-1">
                                      {EXAM_DURATION_PRESETS.map((preset) => {
                                        const active =
                                          examDurationMins === preset.mins;
                                        return (
                                          <button
                                            key={preset.mins}
                                            type="button"
                                            onClick={() => {
                                              setEndTime(
                                                addMinutesToTime24(
                                                  startTime,
                                                  preset.mins
                                                )
                                              );
                                              if (errorMsg) setErrorMsg(null);
                                            }}
                                            className={`rounded-full border px-2 py-0.5 font-mono-tabular text-[10.5px] font-medium transition-colors active:scale-[0.97] ${
                                              active
                                                ? "border-forest bg-forest text-on-forest"
                                                : "border-hairline bg-surface-solid text-ink-muted hover:border-hairline-strong hover:bg-hover hover:text-ink"
                                            }`}
                                          >
                                            {preset.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  }
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {step === 4 && (
                      <>
                        {/* Compact review summary */}
                        <div className="rounded-[5px] border border-hairline bg-subtle p-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface-solid px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-ink">
                              <span
                                aria-hidden="true"
                                className={`h-2 w-2 rounded-full ${
                                  selectedCourse
                                    ? COLOR_TOKEN_STYLES[
                                        selectedCourse.color_token
                                      ].dot
                                    : "bg-forest"
                                }`}
                              />
                              <span>
                                {selectedCourse
                                  ? selectedCourse.code
                                  : "UPM Calendar"}
                              </span>
                            </span>

                            {!isCampus && (
                              <span className="rounded-[4px] border border-hairline bg-surface-solid px-2 py-0.5 font-mono-tabular text-[11px] font-medium uppercase text-ink-muted">
                                {composeSectionLabel(classKind, sectionText)}
                              </span>
                            )}

                            <span
                              className={`rounded-[4px] border px-2 py-0.5 text-[11px] font-medium ${
                                isExam
                                  ? "border-accent bg-accent text-on-accent"
                                  : isCalendarEvent
                                  ? "border-forest-hairline bg-forest-tint text-forest"
                                  : "border-hairline bg-surface-solid text-ink-muted"
                              }`}
                            >
                              {categoryBadgeLabel}
                            </span>
                          </div>

                          <p className="mt-2 text-sm font-semibold text-ink">
                            {title.trim() || "Untitled"}
                          </p>
                          <p className="mt-0.5 font-mono-tabular text-[11.5px] text-ink-muted">
                            {previewScheduleSummary}
                          </p>
                        </div>

                        {!isCampus && (
                          <div>
                            <label
                              htmlFor="deadline-section"
                              className="block text-xs font-medium text-ink"
                            >
                              Section (optional)
                            </label>
                            <input
                              id="deadline-section"
                              type="text"
                              value={sectionText}
                              onChange={(e) => setSectionText(e.target.value)}
                              placeholder="e.g., 1A, 1B"
                              className="mt-1 w-full rounded-[4px] border border-hairline bg-surface-solid px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                            />
                          </div>
                        )}

                        {showNotes && (
                          <div>
                            <label
                              htmlFor="deadline-notes"
                              className="block text-xs font-medium text-ink"
                            >
                              Room / notes (optional)
                            </label>
                            <textarea
                              id="deadline-notes"
                              rows={2}
                              value={description}
                              onChange={(e) => setDescription(e.target.value)}
                              placeholder="e.g., CAS Room 302, bring bluebook, exam coverage..."
                              className="mt-1 w-full rounded-[4px] border border-hairline bg-surface-solid px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                            />
                          </div>
                        )}

                        <label
                          className={`flex w-full items-center justify-between gap-3 rounded-[4px] border border-hairline bg-subtle px-3 py-2.5 transition-colors ${
                            keepEditAnonymous
                              ? ""
                              : "cursor-pointer hover:border-hairline-strong"
                          }`}
                        >
                          <span className="flex items-center gap-2 text-xs font-medium text-ink">
                            <EyeOff className="h-3.5 w-3.5 text-ink-muted" />
                            <span>
                              {keepEditAnonymous
                                ? "Your name stays hidden on this post"
                                : editingDeadline
                                ? "Edit anonymously"
                                : "Post anonymously"}
                            </span>
                          </span>
                          <input
                            type="checkbox"
                            checked={isAnonymous}
                            disabled={keepEditAnonymous}
                            onChange={(e) => setIsAnonymous(e.target.checked)}
                            className="h-4 w-4 rounded-[2px] border-hairline accent-[var(--cs2do-maroon)]"
                          />
                        </label>
                      </>
                    )}

                    {errorMsg && (
                      <div className="rounded-[4px] border border-accent-hairline bg-accent-tint px-3 py-2 text-xs font-medium text-accent">
                        {errorMsg}
                      </div>
                    )}
                  </m.div>
                </AnimatePresence>
              </div>

              {/* Footer navigation */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-hairline bg-subtle/50 px-5 py-3.5">
                {step === 1 ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-[4px] border border-hairline bg-surface-solid px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface-solid px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                )}

                {step < 4 ? (
                  <button
                    key="wizard-next"
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98]"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    key="wizard-submit"
                    type="button"
                    onClick={() => void submitDeadline()}
                    disabled={submitting || !currentUser}
                    className="rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting
                      ? "Saving..."
                      : editingDeadline
                      ? "Save changes"
                      : trusted
                      ? "Publish deadline"
                      : "Submit for approval"}
                  </button>
                )}
              </div>
            </form>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
