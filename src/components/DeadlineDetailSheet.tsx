"use client";

import { ExternalLink, Pencil, Trash2, X } from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  formatDeadlineDateSummary,
  getSafeExternalUrl,
  getTrackLabel,
  isModerator,
} from "@/lib/filters";
import type { Course, PublicDeadline, UserProfile } from "@/types/cs2do";

interface DeadlineDetailSheetProps {
  deadline: PublicDeadline | null;
  course: Course | null;
  currentUser: UserProfile | null;
  onClose: () => void;
  onEdit?: (deadline: PublicDeadline) => void;
  onDelete?: (deadline: PublicDeadline) => void;
}

export function DeadlineDetailSheet({
  deadline,
  course,
  currentUser,
  onClose,
  onEdit,
  onDelete,
}: DeadlineDetailSheetProps) {
  if (!deadline) return null;

  const token = course
    ? COLOR_TOKEN_STYLES[course.color_token]
    : COLOR_TOKEN_STYLES.slate;
  const canModerate = isModerator(currentUser);
  const safeReferenceUrl = getSafeExternalUrl(deadline.reference_url);

  return (
    <div
      className="cs2do-backdrop-in fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={deadline.title}
        onClick={(e) => e.stopPropagation()}
        className="cs2do-drawer-in flex h-full w-full max-w-md flex-col border-l border-[#E2D9C8] bg-[#FAF5EB]"
      >
        <div className="flex items-start justify-between border-b border-[#E2D9C8] px-5 py-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 font-mono-tabular text-xs font-semibold ${token.badge}`}
              >
                {course ? course.code : "UPM Calendar"}
              </span>
              <span className="rounded border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 text-xs font-medium text-[#475467]">
                {getTrackLabel(deadline.track)}
              </span>
              {deadline.section_label && (
                <span className="rounded border border-[#E2D9C8] bg-[#F4EDE1] px-2 py-0.5 font-mono-tabular text-xs font-medium text-[#344054]">
                  {deadline.section_label}
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-[#101828]">
              {deadline.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-[#667085] hover:bg-[#ECE4D5] hover:text-[#101828]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-sm">
          {course && (
            <div>
              <div className="text-xs font-medium text-[#667085]">Subject</div>
              <div className="mt-1 font-medium text-[#101828]">
                {course.code} — {course.title}
              </div>
            </div>
          )}

          {deadline.group_label && (
            <div>
              <div className="text-xs font-medium text-[#667085]">Group</div>
              <div className="mt-1 font-medium text-[#101828]">
                {deadline.group_label}
              </div>
            </div>
          )}

          <div>
            <div className="text-xs font-medium text-[#667085]">
              Date &amp; schedule
            </div>
            <div className="mt-1 font-mono-tabular text-sm font-semibold text-[#101828]">
              {formatDeadlineDateSummary(deadline)}
            </div>
            {deadline.date_precision === "approximate" && (
              <p className="mt-0.5 text-xs text-amber-700">
                Marked as approximate — confirm exact date with prof/GC.
              </p>
            )}
          </div>

          {deadline.description && (
            <div>
              <div className="text-xs font-medium text-[#667085]">Notes</div>
              <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#344054]">
                {deadline.description}
              </p>
            </div>
          )}

          {safeReferenceUrl && (
            <div>
              <div className="text-xs font-medium text-[#667085]">
                Submission / reference link
              </div>
              <a
                href={safeReferenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 font-medium text-[#7B1113] underline-offset-2 hover:underline"
              >
                <span className="truncate">{safeReferenceUrl}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>
          )}

          <div className="rounded-lg border border-[#E2D9C8] bg-[#F4EDE1] p-3 text-xs text-[#475467]">
            Posted by{" "}
            <span className="font-semibold text-[#101828]">
              {deadline.author_display_name}
            </span>
            {deadline.is_anonymous && (
              <span className="ml-1 text-[#667085]">
                (identity masked at database layer)
              </span>
            )}
          </div>
        </div>

        {canModerate && (onEdit || onDelete) && (
          <div className="flex items-center justify-end gap-2 border-t border-[#E2D9C8] px-5 py-3.5">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(deadline)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3C7B4] bg-[#FAF5EB] px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F4EDE1]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(deadline)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
