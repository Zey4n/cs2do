"use client";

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
import { useDialog } from "@/lib/hooks/useDialog";
import {
  formatDeadlineDateSummary,
  formatEntryTimestamp,
  formatRelativeCountdown,
  getSafeExternalUrl,
  getTrackLabel,
  isModerator,
  parseUpdateHistoryLine,
} from "@/lib/filters";
import { POPUP_EXIT } from "@/lib/motion";
import type { Course, PublicDeadline, UserProfile } from "@/types/cs2do";

interface DeadlineDetailSheetProps {
  deadline: PublicDeadline | null;
  course: Course | null;
  currentUser: UserProfile | null;
  isCompleted?: boolean;
  isArchived?: boolean;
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
  isArchived = false,
  onToggleComplete,
  onClose,
  onEdit,
  onDelete,
}: DeadlineDetailSheetProps) {
  const dialogRef = useDialog<HTMLElement>(Boolean(deadline), onClose);
  useBodyScrollLock(Boolean(deadline));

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
            className="fixed inset-0 touch-none bg-[var(--cs2do-backdrop)]"
            aria-hidden="true"
          />

          <m.aside
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            aria-label={deadline.title}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%", transition: POPUP_EXIT }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline bg-surface-solid"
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
                  <div className="text-xs font-medium text-ink-muted">
                    Subject
                  </div>
                  <div className="mt-1 font-medium text-ink">
                    {course.code}: {course.title}
                  </div>
                </div>
              )}

              {deadline.group_label && (
                <div>
                  <div className="text-xs font-medium text-ink-muted">Group</div>
                  <div className="mt-1 font-medium text-ink">
                    {deadline.group_label}
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-ink-muted">
                  Date &amp; schedule (PHT)
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2 font-mono-tabular text-sm font-medium text-ink">
                  <span>{formatDeadlineDateSummary(deadline)}</span>
                  {countdown && (
                    <span
                      className={`text-xs ${
                        countdown.isImminent
                          ? "font-semibold text-clock"
                          : "text-ink-muted"
                      }`}
                    >
                      {countdown.label}
                    </span>
                  )}
                </div>
                {deadline.date_precision === "approximate" && (
                  <p className="mt-1 text-xs text-accent">
                    Marked as tentative — confirm exact date with prof or GC.
                  </p>
                )}
              </div>

              {deadline.description && (
                <div>
                  <div className="text-xs font-medium text-ink-muted">
                    Notes
                  </div>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed text-ink">
                    {deadline.description}
                  </p>
                </div>
              )}

              {safeReferenceUrl && (
                <div>
                  <div className="text-xs font-medium text-ink-muted">
                    Submission / reference link
                  </div>
                  <a
                    href={safeReferenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex max-w-full items-center gap-1.5 font-medium text-accent underline-offset-2 hover:underline"
                  >
                    <span className="truncate">{safeReferenceUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              )}

              {/* Entry History Archival Box */}
              <div className="space-y-2.5 rounded-[4px] border border-hairline bg-subtle p-3.5">
                <div className="text-xs font-semibold text-ink">
                  Entry History
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="space-y-1.5">
                    <div className="text-ink-muted">Added by</div>
                    <div className="flex items-center justify-between gap-2 rounded-[4px] border border-hairline bg-surface-solid px-2.5 py-2">
                      <span
                        title={deadline.author_display_name}
                        className="min-w-0 truncate font-medium text-ink"
                      >
                        {deadline.author_display_name}
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-mono-tabular text-[11px] text-ink-muted">
                        {formatEntryTimestamp(deadline.created_at)}
                      </span>
                    </div>
                  </div>

                  {deadline.update_history &&
                  deadline.update_history.length > 0 ? (
                    <div className="space-y-2 border-t border-hairline pt-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-ink-muted">Update history</span>
                        <span className="font-mono-tabular text-[11px] text-ink-muted">
                          {deadline.update_history.length}{" "}
                          {deadline.update_history.length === 1
                            ? "edit"
                            : "edits"}
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {deadline.update_history.map((entry, idx) => {
                          const summaryLines = entry.summary
                            ? entry.summary.split("\n").filter(Boolean)
                            : [];
                          return (
                            <li
                              key={`${entry.updated_at}-${idx}`}
                              className="rounded-[4px] border border-hairline bg-surface-solid px-2.5 py-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  title={entry.updated_by_name}
                                  className="min-w-0 truncate font-medium text-ink"
                                >
                                  {entry.updated_by_name}
                                </span>
                                <span className="shrink-0 whitespace-nowrap font-mono-tabular text-[11px] text-ink-muted">
                                  {formatEntryTimestamp(entry.updated_at)}
                                </span>
                              </div>
                              {summaryLines.length > 0 && (
                                <div className="mt-1 space-y-0.5 text-[11.5px] leading-relaxed text-ink-muted">
                                  {summaryLines.map((line, lineIdx) => (
                                    <p key={lineIdx} className="break-words">
                                      {parseUpdateHistoryLine(line).map(
                                        (segment, segIdx) =>
                                          segment.emphasize ? (
                                            <strong
                                              key={segIdx}
                                              className="font-semibold text-ink"
                                            >
                                              {segment.text}
                                            </strong>
                                          ) : (
                                            <span key={segIdx}>
                                              {segment.text}
                                            </span>
                                          )
                                      )}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : deadline.updated_at &&
                    deadline.updated_at !== deadline.created_at ? (
                    <div className="flex items-baseline justify-between gap-3 border-t border-hairline pt-2">
                      <span className="shrink-0 whitespace-nowrap text-ink-muted">
                        Last updated
                      </span>
                      <span className="font-mono-tabular text-right text-ink">
                        {formatEntryTimestamp(deadline.updated_at)}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-baseline justify-between gap-3 border-t border-hairline pt-2">
                      <span className="shrink-0 whitespace-nowrap text-ink-muted">
                        Update history
                      </span>
                      <span className="text-right text-ink-muted">
                        No edits yet
                      </span>
                    </div>
                  )}
                </div>
                {deadline.is_anonymous && (
                  <p className="border-t border-hairline pt-2 text-[11.5px] text-ink-muted">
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
                      const showUndone = isCompleted || isArchived;
                      onToggleComplete(deadline);
                      if (!showUndone && currentUser) onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                      isCompleted || isArchived
                        ? "border-hairline bg-surface-solid text-ink hover:border-hairline-strong hover:bg-hover"
                        : "border-forest-hairline bg-forest-tint text-forest hover:bg-forest-tint/80"
                    }`}
                  >
                    {isCompleted || isArchived ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Mark as Undone</span>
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
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline bg-surface-solid px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(deadline)}
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-accent-hairline bg-accent-tint px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent-tint/80 active:scale-[0.98]"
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
