"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import { AlertCircle, CheckCircle2, EyeOff, ShieldAlert, X } from "lucide-react";
import {
  LedgerSelect,
  type LedgerSelectOption,
} from "@/components/LedgerSelect";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import {
  PRESTIGE_AUTO_APPROVE_THRESHOLD,
  formatDeadlineDateSummary,
  getManilaDateKey,
  isUserTrusted,
} from "@/lib/filters";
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
  onClose: () => void;
  onSubmit: (
    input: CreateDeadlineInput,
    editingId?: string
  ) => Promise<{ ok: boolean; error?: string; status?: string }>;
}

type ClassKind = "lec" | "lab";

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
  onClose,
  onSubmit,
}: AddDeadlineModalProps) {
  const selectableCourses = useMemo(
    () =>
      courses.filter(
        (c) => c.is_active || c.id === editingDeadline?.course_id
      ),
    [courses, editingDeadline?.course_id]
  );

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

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (editingDeadline) {
      const nextCat =
        editingDeadline.category === "activity"
          ? "task"
          : editingDeadline.category === "suspension"
          ? "academic"
          : editingDeadline.category;
      const parsedSection = parseSectionLabel(editingDeadline.section_label);

      setCourseId(editingDeadline.course_id ?? "campus");
      setTitle(editingDeadline.title);
      setCategory(nextCat);
      setClassKind(parsedSection.kind);
      setSectionText(parsedSection.section);
      setStartDate(isoToLocalDateInput(editingDeadline.start_at));
      setStartTime(
        isoToLocalTimeInput(
          editingDeadline.start_at,
          nextCat === "exam" ? "17:00" : "23:59"
        )
      );
      setEndTime(isoToLocalTimeInput(editingDeadline.end_at, "19:00"));
      setDescription(editingDeadline.description ?? "");
      setIsAnonymous(false);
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
  }, [open, editingDeadline, selectableCourses]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const handleCourseChange = (nextId: string) => {
    setCourseId(nextId);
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
  const showNotes = isExam || Boolean(editingDeadline && description.trim());

  const resolvedTrack: Track = useMemo(() => {
    if (isCampus) return "both";
    return courses.find((c) => c.id === courseId)?.track ?? "both";
  }, [isCampus, courses, courseId]);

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
        dotClassName: "bg-[#0F5132]",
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
      { value: "exam", label: "Exam", dotClassName: "bg-[#7B1113]" },
    ];
    if (
      editingDeadline?.category === "academic" ||
      editingDeadline?.category === "suspension"
    ) {
      opts.push({
        value: "academic",
        label: "UPM Calendar",
        dotClassName: "bg-[#0F5132]",
      });
    } else if (editingDeadline?.category === "holiday") {
      opts.push({
        value: "holiday",
        label: "Holiday",
        dotClassName: "bg-[#0F5132]",
      });
    }
    return opts;
  }, [editingDeadline]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setErrorMsg(
        "Sign in with your UP email (or pick a student persona in Demo mode) first."
      );
      return;
    }

    if (!courseId) {
      setErrorMsg("Select a subject first.");
      return;
    }

    if (isExam && endTime <= startTime) {
      setErrorMsg("Exam end time must be later than start time.");
      return;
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
      group_label: editingDeadline?.group_label ?? null,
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
      reference_url: editingDeadline?.reference_url ?? null,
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

  useBodyScrollLock(open);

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
            className="fixed inset-0 touch-none bg-ink/35"
            aria-hidden="true"
          />

          <m.div
            role="dialog"
            aria-modal="true"
            aria-label={editingDeadline ? "Edit deadline" : "Add deadline"}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 440, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[calc(var(--cs2do-vh)*0.9)] w-full max-w-lg flex-col overflow-hidden rounded-[6px] border border-hairline bg-surface"
          >
            <div className="flex touch-none items-center justify-between border-b border-hairline bg-subtle px-5 py-4">
              <h2 className="font-serif-display text-lg font-semibold text-ink">
                {editingDeadline ? "Edit deadline" : "Add deadline"}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4"
            >
              {!currentUser ? (
                <div className="flex items-start gap-2 rounded-[4px] border border-[#E4D5B8] bg-[#FAF4E8] p-3 text-xs text-[#5C3D0E]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Sign in with your allowlisted <code>@up.edu.ph</code> email
                    (or switch Persona in Demo mode) to post.
                  </span>
                </div>
              ) : (
                <div
                  className={`flex items-center gap-2 rounded-[4px] border px-3 py-2 text-xs font-medium ${
                    trusted
                      ? "border-[#C8DFD1] bg-[#ECF6F0] text-[#0F5132]"
                      : "border-[#E4D5B8] bg-[#FAF4E8] text-[#5C3D0E]"
                  }`}
                >
                  {trusted ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        Trusted contributor ({currentUser.prestige_score}{" "}
                        Prestige) — publishes immediately.
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      <span>
                        Goes to Moderator approval queue (
                        {currentUser.prestige_score}/
                        {PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige to
                        auto-approve).
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Subject */}
              <div>
                <label
                  htmlFor="deadline-subject"
                  className="block text-xs font-medium text-[#171B1F]"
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

              {/* Class type -> Category */}
              <div
                className={`grid gap-3 ${
                  !isCampus ? "sm:grid-cols-2" : "grid-cols-1"
                }`}
              >
                {!isCampus && (
                  <div>
                    <span className="block text-xs font-medium text-[#171B1F]">
                      Class type
                    </span>
                    <LayoutGroup id="modal-class-type">
                      <div className="mt-1 grid grid-cols-2 rounded-[4px] border border-[#E1DDD3] bg-[#EFECE4] p-0.5">
                        {(["lec", "lab"] as const).map((kind) => {
                          const active = classKind === kind;
                          return (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => setClassKind(kind)}
                              className={`relative rounded-[2px] py-1.5 font-mono-tabular text-xs font-medium uppercase transition-colors ${
                                active
                                  ? "text-[#FFFFFF]"
                                  : "text-[#5A626A] hover:text-[#171B1F]"
                              }`}
                            >
                              {active && (
                                <m.span
                                  layoutId="modal-class-type-pill"
                                  className="pointer-events-none absolute inset-0 rounded-[2px] bg-[#7B1113]"
                                  transition={{
                                    type: "spring",
                                    stiffness: 460,
                                    damping: 36,
                                  }}
                                />
                              )}
                              <span className="relative z-10">{kind}</span>
                            </button>
                          );
                        })}
                      </div>
                    </LayoutGroup>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="deadline-category"
                    className="block text-xs font-medium text-[#171B1F]"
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
              </div>

              {/* Title */}
              <div>
                <label
                  htmlFor="deadline-title"
                  className="block text-xs font-medium text-[#171B1F]"
                >
                  Title *
                </label>
                <input
                  id="deadline-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., MP1 Submission, First Long Exam"
                  className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-2 text-sm text-[#171B1F] placeholder:text-[#5A626A] focus:border-[#7B1113] focus:outline-none"
                />
                {duplicateHints.length > 0 && !editingDeadline && (
                  <p className="mt-1 truncate text-[11px] text-[#5A626A]">
                    Existing:{" "}
                    {duplicateHints
                      .map((d) => `${d.title} (${formatDeadlineDateSummary(d)})`)
                      .join(" · ")}
                  </p>
                )}
              </div>

              {/* Section (optional) */}
              {!isCampus && (
                <div>
                  <label
                    htmlFor="deadline-section"
                    className="block text-xs font-medium text-[#171B1F]"
                  >
                    Section (optional)
                  </label>
                  <input
                    id="deadline-section"
                    type="text"
                    value={sectionText}
                    onChange={(e) => setSectionText(e.target.value)}
                    placeholder="e.g., 1A, 1B"
                    className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-2 text-sm text-[#171B1F] placeholder:text-[#5A626A] focus:border-[#7B1113] focus:outline-none"
                  />
                </div>
              )}

              {/* Date & Time (Time Range when Exam) */}
              <div className="rounded-[4px] border border-[#E1DDD3] bg-[#F8F6F1] p-3">
                <div
                  className={`grid gap-3 ${
                    isCalendarEvent
                      ? "grid-cols-1"
                      : isExam
                      ? "sm:grid-cols-3"
                      : "sm:grid-cols-2"
                  }`}
                >
                  <div>
                    <label
                      htmlFor="deadline-date"
                      className="block text-xs font-medium text-[#5A626A]"
                    >
                      Date (PHT)
                    </label>
                    <input
                      id="deadline-date"
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-1.5 font-mono-tabular text-sm text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
                    />
                  </div>

                  {!isCalendarEvent && (
                    <div>
                      <label
                        htmlFor="deadline-start-time"
                        className="block text-xs font-medium text-[#5A626A]"
                      >
                        {isExam ? "Start time" : "Time"}
                      </label>
                      <input
                        id="deadline-start-time"
                        type="time"
                        required
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-1.5 font-mono-tabular text-sm text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
                      />
                    </div>
                  )}

                  {isExam && (
                    <div>
                      <label
                        htmlFor="deadline-end-time"
                        className="block text-xs font-medium text-[#5A626A]"
                      >
                        End time
                      </label>
                      <input
                        id="deadline-end-time"
                        type="time"
                        required
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-1.5 font-mono-tabular text-sm text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Room / Notes (shown for Exams) */}
              <AnimatePresence initial={false}>
                {showNotes && (
                  <m.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <label
                      htmlFor="deadline-notes"
                      className="block text-xs font-medium text-[#171B1F]"
                    >
                      Room / notes (optional)
                    </label>
                    <textarea
                      id="deadline-notes"
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g., CAS Room 302, bring bluebook, exam coverage..."
                      className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3 py-2 text-sm text-[#171B1F] placeholder:text-[#5A626A] focus:border-[#7B1113] focus:outline-none"
                    />
                  </m.div>
                )}
              </AnimatePresence>

              {/* Post / Edit Anonymously */}
              <label className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[4px] border border-[#E1DDD3] bg-[#F8F6F1] px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-[#171B1F]">
                  <EyeOff className="h-3.5 w-3.5 text-[#5A626A]" />
                  <span>
                    {editingDeadline ? "Edit anonymously" : "Post anonymously"}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded-[2px] border-[#E1DDD3] accent-[#7B1113]"
                />
              </label>

              {errorMsg && (
                <div className="rounded-[4px] border border-[#E8CDCC] bg-[#FDF1F1] px-3 py-2 text-xs font-medium text-[#7B1113]">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-hairline pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-[4px] border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !currentUser}
                  className="rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-surface transition-colors hover:bg-accent-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingDeadline
                    ? "Save changes"
                    : trusted
                    ? "Publish deadline"
                    : "Submit for approval"}
                </button>
              </div>
            </form>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
