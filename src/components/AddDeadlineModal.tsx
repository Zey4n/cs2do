"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, EyeOff, ShieldAlert, X } from "lucide-react";
import {
  PRESTIGE_AUTO_APPROVE_THRESHOLD,
  formatDeadlineDateSummary,
  isUserTrusted,
} from "@/lib/filters";
import type {
  Course,
  CreateDeadlineInput,
  DatePrecision,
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

function isoToLocalDateInput(iso: string | null | undefined): string {
  if (!iso) return "2027-01-25";
  return iso.slice(0, 10);
}

function isoToLocalTimeInput(iso: string | null | undefined): string {
  if (!iso || iso.length < 16) return "23:59";
  return iso.slice(11, 16);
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
  const [courseId, setCourseId] = useState<string>(courses[0]?.id ?? "campus");
  const [title, setTitle] = useState("");
  const [groupLabel, setGroupLabel] = useState("");
  const [sectionLabel, setSectionLabel] = useState("");
  const [category, setCategory] = useState<DeadlineCategory>("task");
  const [track, setTrack] = useState<Track>(courses[0]?.track ?? "both");
  const [datePrecision, setDatePrecision] = useState<DatePrecision>("exact");
  const [startDate, setStartDate] = useState("2027-02-05");
  const [startTime, setStartTime] = useState("23:59");
  const [endDate, setEndDate] = useState("2027-02-07");
  const [isAllDay, setIsAllDay] = useState(false);
  const [customDateText, setCustomDateText] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (editingDeadline) {
      setCourseId(editingDeadline.course_id ?? "campus");
      setTitle(editingDeadline.title);
      setGroupLabel(editingDeadline.group_label ?? "");
      setSectionLabel(editingDeadline.section_label ?? "");
      setCategory(
        editingDeadline.category === "activity"
          ? "task"
          : editingDeadline.category === "suspension"
          ? "academic"
          : editingDeadline.category
      );
      setTrack(editingDeadline.track);
      setDatePrecision(editingDeadline.date_precision);
      setStartDate(isoToLocalDateInput(editingDeadline.start_at));
      setStartTime(isoToLocalTimeInput(editingDeadline.start_at));
      setEndDate(isoToLocalDateInput(editingDeadline.end_at ?? editingDeadline.start_at));
      setIsAllDay(editingDeadline.is_all_day);
      setCustomDateText(editingDeadline.custom_date_text ?? "");
      setReferenceUrl(editingDeadline.reference_url ?? "");
      setDescription(editingDeadline.description ?? "");
      setIsAnonymous(editingDeadline.is_anonymous);
    } else {
      const first = courses[0];
      setCourseId(first?.id ?? "campus");
      setTrack(first?.track ?? "both");
      setTitle("");
      setGroupLabel("");
      setSectionLabel("");
      setCategory("task");
      setDatePrecision("exact");
      setStartDate("2027-02-05");
      setStartTime("23:59");
      setEndDate("2027-02-07");
      setIsAllDay(false);
      setCustomDateText("");
      setReferenceUrl("");
      setDescription("");
      setIsAnonymous(false);
    }
  }, [open, editingDeadline, courses]);

  const handleCourseChange = (nextId: string) => {
    setCourseId(nextId);
    if (nextId === "campus") {
      setTrack("both");
      if (category === "task" || category === "exam") {
        setCategory("academic");
      }
      return;
    }
    const found = courses.find((c) => c.id === nextId);
    if (found) {
      setTrack(found.track);
      if (category === "academic" || category === "holiday") {
        setCategory("task");
      }
    }
  };

  const duplicateHints = useMemo(() => {
    const resolvedCourseId = courseId === "campus" ? null : courseId;
    return existingDeadlines
      .filter((d) => d.course_id === resolvedCourseId && d.id !== editingDeadline?.id)
      .slice(0, 3);
  }, [courseId, existingDeadlines, editingDeadline]);

  if (!open) return null;

  const trusted = isUserTrusted(currentUser);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setErrorMsg("Sign in with your UP email (or pick a student persona in Demo mode) first.");
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);

    let startAtIso: string | null = null;
    let endAtIso: string | null = null;

    if (datePrecision !== "tba") {
      const timePart = isAllDay ? "00:00:00" : `${startTime || "23:59"}:00`;
      startAtIso = `${startDate}T${timePart}+08:00`;
      if (datePrecision === "range") {
        endAtIso = `${endDate || startDate}T23:59:59+08:00`;
      }
    }

    const payload: CreateDeadlineInput = {
      semester_id: semesterId,
      course_id: courseId === "campus" ? null : courseId,
      title: title.trim(),
      group_label: groupLabel.trim() || null,
      section_label: sectionLabel.trim() || null,
      description: description.trim() || null,
      category,
      track,
      date_precision: datePrecision,
      start_at: startAtIso,
      end_at: endAtIso,
      is_all_day: datePrecision === "tba" ? true : isAllDay,
      custom_date_text: customDateText.trim() || null,
      reference_url: referenceUrl.trim() || null,
      is_anonymous: isAnonymous,
    };

    const res = await onSubmit(payload, editingDeadline?.id);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "Failed to save deadline.");
      return;
    }
    onClose();
  };

  return (
    <div
      className="cs2do-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingDeadline ? "Edit deadline" : "Add deadline"}
        onClick={(e) => e.stopPropagation()}
        className="cs2do-modal-in flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#E2D9C8] bg-[#FAF5EB]"
      >
        <div className="flex items-center justify-between border-b border-[#E2D9C8] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#101828]">
              {editingDeadline ? "Edit deadline" : "Add deadline"}
            </h2>
            <p className="text-xs text-[#667085]">
              Shared major subjects &amp; UPM calendar only (no GEs/PEs)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#667085] hover:bg-[#ECE4D5] hover:text-[#101828]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {!currentUser && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                You are currently viewing as a Guest. Sign in with your allowlisted{" "}
                <code>@up.edu.ph</code> email (or switch Persona at the top in Demo mode) to post.
              </span>
            </div>
          )}

          {currentUser && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                trusted
                  ? "border-emerald-200 bg-[#ECFDF3] text-[#14532D]"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              {trusted ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Trusted contributor ({currentUser.prestige_score} Prestige) — publishes immediately.
                  </span>
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>
                    Goes to Block Rep approval queue ({currentUser.prestige_score}/{PRESTIGE_AUTO_APPROVE_THRESHOLD} Prestige to unlock auto-approve).
                  </span>
                </>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                Subject / scope
              </label>
              <select
                value={courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
              >
                {enrolledCourseIds && enrolledCourseIds.size > 0 ? (
                  <>
                    <optgroup label="My subjects">
                      {courses
                        .filter((c) => enrolledCourseIds.has(c.id))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.code} — {c.title}
                          </option>
                        ))}
                    </optgroup>
                    {courses.some((c) => !enrolledCourseIds.has(c.id)) && (
                      <optgroup label="Other BSCS subjects">
                        {courses
                          .filter((c) => !enrolledCourseIds.has(c.id))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.code} — {c.title}
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </>
                ) : (
                  courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))
                )}
                <option value="campus">General / UPM Academic Calendar</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                Track visibility
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as Track)}
                className="mt-1 w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
              >
                <option value="both">Both tracks (Shared)</option>
                <option value="statcomp">StatComp only</option>
                <option value="hi">HI only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Final Lab Exam, MP1 Submission, First Long Exam"
              className="mt-1 w-full rounded-lg border border-[#D3C7B4] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
            />
          </div>

          {duplicateHints.length > 0 && !editingDeadline && (
            <div className="rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] p-2.5 text-xs">
              <div className="font-medium text-[#475467]">
                Already on the board for this subject (avoid duplicates):
              </div>
              <ul className="mt-1 space-y-0.5 text-[#667085]">
                {duplicateHints.map((d) => (
                  <li key={d.id} className="truncate">
                    · {d.title} ({formatDeadlineDateSummary(d)})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DeadlineCategory)}
                className="mt-1 w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
              >
                <option value="task">Deadline</option>
                <option value="exam">Exam</option>
                <option value="academic">UPM Calendar</option>
                <option value="holiday">Holiday</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                Section (optional)
              </label>
              <input
                type="text"
                value={sectionLabel}
                onChange={(e) => setSectionLabel(e.target.value)}
                placeholder="Lab 1A, Lab 1B, Lec"
                className="mt-1 w-full rounded-lg border border-[#D3C7B4] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                GC Group (optional)
              </label>
              <input
                type="text"
                value={groupLabel}
                onChange={(e) => setGroupLabel(e.target.value)}
                placeholder="e.g., Final Lab Exam"
                className="mt-1 w-full rounded-lg border border-[#D3C7B4] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#344054]">
                Date format
              </span>
              <div className="inline-flex rounded-md border border-[#E2D9C8] bg-[#FAF5EB] p-0.5 text-xs">
                {(
                  [
                    ["exact", "Exact"],
                    ["range", "Range"],
                    ["approximate", "Around"],
                    ["tba", "TBA"],
                  ] as Array<[DatePrecision, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDatePrecision(mode)}
                    className={`rounded px-2.5 py-1 font-medium transition ${
                      datePrecision === mode
                        ? "bg-[#7B1113] text-white"
                        : "text-[#475467] hover:text-[#101828]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {datePrecision !== "tba" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#475467]">
                    {datePrecision === "range" ? "Start date" : "Due date"}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-1.5 font-mono-tabular text-sm text-[#101828]"
                  />
                </div>

                {datePrecision === "range" ? (
                  <div>
                    <label className="block text-xs font-medium text-[#475467]">
                      End date
                    </label>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-1.5 font-mono-tabular text-sm text-[#101828]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#475467]">
                      Time (Manila)
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        type="time"
                        disabled={isAllDay}
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-1.5 font-mono-tabular text-sm text-[#101828] disabled:bg-[#ECE4D5] disabled:text-[#98A2B3]"
                      />
                      <label className="flex shrink-0 items-center gap-1.5 text-xs text-[#475467]">
                        <input
                          type="checkbox"
                          checked={isAllDay}
                          onChange={(e) => setIsAllDay(e.target.checked)}
                          className="rounded border-[#D3C7B4]"
                        />
                        All day
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#475467]">
                Custom display text (optional — e.g., &quot;Dec. 3(Thu) or Dec. 4(Fri), 5pm-7pm&quot;)
              </label>
              <input
                type="text"
                value={customDateText}
                onChange={(e) => setCustomDateText(e.target.value)}
                placeholder="Leave blank to auto-format"
                className="mt-1 w-full rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-1.5 text-xs text-[#101828]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                Submission / reference URL
              </label>
              <input
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://uvle.up.edu.ph/..."
                className="mt-1 w-full rounded-lg border border-[#D3C7B4] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] p-2.5">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="mt-0.5 rounded border-[#D3C7B4]"
                />
                <div className="text-xs">
                  <div className="flex items-center gap-1 font-semibold text-[#101828]">
                    <EyeOff className="h-3.5 w-3.5 text-[#475467]" />
                    <span>Post anonymously</span>
                  </div>
                  <p className="text-[11px] text-[#667085]">
                    Hides your name publicly. Block Reps still see it for moderation, and you still earn Prestige.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Notes / coverage
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Exam coverage, room number, or submission instructions..."
              className="mt-1 w-full rounded-lg border border-[#D3C7B4] px-3 py-2 text-sm text-[#101828] focus:border-[#7B1113] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#E2D9C8] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-4 py-2 text-sm font-medium text-[#344054] hover:bg-[#F4EDE1]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !currentUser}
              className="rounded-lg bg-[#7B1113] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#610D0F] disabled:cursor-not-allowed disabled:opacity-50"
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
      </div>
    </div>
  );
}
