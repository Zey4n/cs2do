"use client";

import { useEffect } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  COLOR_TOKEN_STYLES,
} from "@/lib/constants/curriculum";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import {
  formatDeadlineDateSummary,
  formatEntryTimestamp,
  formatRelativeCountdown,
  getSafeExternalUrl,
  getTrackLabel,
  isModerator,
} from "@/lib/filters";
import type { Course, PublicDeadline, UserProfile } from "@/types/cs2do";

interface DeadlineDetailSheetProps {
  deadline: PublicDeadline | null;
  course: Course | null;
  currentUser: UserProfile | null;
  isCompleted?: boolean;
  onToggleComplete?: (deadline: PublicDeadline) => void;
  onClose: () => void;
  onEdit?: (deadline: PublicDeadline) => void;
  onDelete?: (deadline: PublicDeadline) => void;
}

export function DeadlineDetailSheet({
  deadline,
  course,
  currentUser,
  isCompleted = false,
  onToggleComplete,
  onClose,
  onEdit,
  onDelete,
}: DeadlineDetailSheetProps) {
  useBodyScrollLock(Boolean(deadline));

  useEffect(() => {
    if (!deadline) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [deadline, onClose]);

  const token = course
    ? COLOR_TOKEN_STYLES[course.color_token]
    : COLOR_TOKEN_STYLES.slate;
  const canModerate = isModerator(currentUser);
  const canToggleComplete = Boolean(
    deadline &&
      onToggleComplete &&
      (deadline.category === "task" ||
        deadline.category === "exam" ||
        deadline.category === "activity")
  );
  const safeReferenceUrl = deadline
    ? getSafeExternalUrl(deadline.reference_url)
    : null;
  const countdown = deadline ? formatRelativeCountdown(deadline) : null;

  return (
    <AnimatePresence>
      {deadline && (
        <div className="fixed inset-0 z-50 flex justify-end overscroll-none">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 touch-none bg-ink/30"
            aria-hidden="true"
          />

          <m.aside
            role="dialog"
            aria-modal="true"
            aria-label={deadline.title}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline bg-surface"
          >
            <div className="flex touch-none items-start justify-between border-b border-hairline bg-subtle px-5 py-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 font-mono-tabular text-xs font-medium ${
                      course
                        ? token.badge
                        : "border-forest-hairline bg-forest-tint text-forest"
                    }`}
                  >
                    {course ? course.code : "UPM Calendar"}
                  </span>
                  <span className="rounded-[4px] border border-hairline bg-surface px-2 py-0.5 text-xs font-medium text-ink-muted">
                    {getTrackLabel(deadline.track)}
                  </span>
                  {deadline.section_label && (
                    <span className="rounded-[4px] border border-hairline bg-rail px-2 py-0.5 font-mono-tabular text-xs font-medium text-ink">
                      {deadline.section_label.toUpperCase()}
                    </span>
                  )}
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-forest-hairline bg-forest-tint px-2 py-0.5 text-xs font-medium text-forest">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Done</span>
                    </span>
                  )}
                </div>
                <h2 className="font-serif-display text-xl font-semibold leading-snug text-ink">
                  {deadline.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 text-sm">
              {course && (
                <div>
                  <div className="text-xs font-medium text-[#5A626A]">
                    Subject
                  </div>
                  <div className="mt-1 font-medium text-[#171B1F]">
                    {course.code}: {course.title}
                  </div>
                </div>
              )}

              {deadline.group_label && (
                <div>
                  <div className="text-xs font-medium text-[#5A626A]">Group</div>
                  <div className="mt-1 font-medium text-[#171B1F]">
                    {deadline.group_label}
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-[#5A626A]">
                  Date &amp; schedule (PHT)
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2 font-mono-tabular text-sm font-medium text-[#171B1F]">
                  <span>{formatDeadlineDateSummary(deadline)}</span>
                  {countdown && (
                    <span
                      className={`text-xs ${
                        countdown.isImminent
                          ? "font-semibold text-[#7B1113]"
                          : "text-[#5A626A]"
                      }`}
                    >
                      {countdown.label}
                    </span>
                  )}
                </div>
                {deadline.date_precision === "approximate" && (
                  <p className="mt-1 text-xs text-[#7B1113]">
                    Marked as tentative — confirm exact date with prof or GC.
                  </p>
                )}
              </div>

              {deadline.description && (
                <div>
                  <div className="text-xs font-medium text-[#5A626A]">
                    Notes
                  </div>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#171B1F]">
                    {deadline.description}
                  </p>
                </div>
              )}

              {safeReferenceUrl && (
                <div>
                  <div className="text-xs font-medium text-[#5A626A]">
                    Submission / reference link
                  </div>
                  <a
                    href={safeReferenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex max-w-full items-center gap-1.5 font-medium text-[#7B1113] underline-offset-2 hover:underline"
                  >
                    <span className="truncate">{safeReferenceUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              )}

              {/* Entry History Archival Box */}
              <div className="space-y-2.5 rounded-[4px] border border-[#E1DDD3] bg-[#F8F6F1] p-3.5">
                <div className="text-xs font-semibold text-[#171B1F]">
                  Entry History
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="shrink-0 whitespace-nowrap text-[#5A626A]">
                      Added by
                    </span>
                    <span className="font-mono-tabular text-right text-[#171B1F]">
                      {deadline.author_display_name} ·{" "}
                      {formatEntryTimestamp(deadline.created_at)}
                    </span>
                  </div>

                  {deadline.update_history &&
                  deadline.update_history.length > 0 ? (
                    <div className="space-y-2 border-t border-[#E1DDD3] pt-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[#5A626A]">Update history</span>
                        <span className="font-mono-tabular text-[11px] text-[#5A626A]">
                          {deadline.update_history.length}{" "}
                          {deadline.update_history.length === 1
                            ? "edit"
                            : "edits"}
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {deadline.update_history.map((entry, idx) => (
                          <li
                            key={`${entry.updated_at}-${idx}`}
                            className="rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2.5 py-2"
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                              <span className="font-medium text-[#171B1F]">
                                {entry.updated_by_name}
                              </span>
                              <span className="font-mono-tabular text-[11px] text-[#5A626A]">
                                {formatEntryTimestamp(entry.updated_at)}
                              </span>
                            </div>
                            {entry.summary && (
                              <p className="mt-0.5 text-[11.5px] text-[#5A626A]">
                                {entry.summary}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : deadline.updated_at &&
                    deadline.updated_at !== deadline.created_at ? (
                    <div className="flex items-baseline justify-between gap-3 border-t border-[#E1DDD3] pt-2">
                      <span className="shrink-0 whitespace-nowrap text-[#5A626A]">
                        Last updated
                      </span>
                      <span className="font-mono-tabular text-right text-[#171B1F]">
                        {formatEntryTimestamp(deadline.updated_at)}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-baseline justify-between gap-3 border-t border-[#E1DDD3] pt-2">
                      <span className="shrink-0 whitespace-nowrap text-[#5A626A]">
                        Update history
                      </span>
                      <span className="text-right text-[#5A626A]">
                        No edits yet
                      </span>
                    </div>
                  )}
                </div>
                {deadline.is_anonymous && (
                  <p className="border-t border-[#E1DDD3] pt-2 text-[11.5px] text-[#5A626A]">
                    Submitted anonymously (author identity masked at the database layer).
                  </p>
                )}
              </div>
            </div>

            {(canToggleComplete || (canModerate && (onEdit || onDelete))) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-subtle px-5 py-3.5">
                {canToggleComplete && onToggleComplete ? (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleComplete(deadline);
                      if (!isCompleted) onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                      isCompleted
                        ? "border-hairline bg-surface text-ink hover:border-hairline-strong hover:bg-hover"
                        : "border-forest-hairline bg-forest-tint text-forest hover:bg-[#DCEFE4]"
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Mark as undone</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Mark as done</span>
                      </>
                    )}
                  </button>
                ) : (
                  <span />
                )}

                {canModerate && (onEdit || onDelete) && (
                  <div className="flex items-center gap-2">
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(deadline)}
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(deadline)}
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-accent-hairline bg-accent-tint px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-[#FBECEB] active:scale-[0.98]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </m.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
