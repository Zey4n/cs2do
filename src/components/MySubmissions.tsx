"use client";

import { Clock, Pencil, RotateCcw, Trash2, X, XCircle } from "lucide-react";
import { CourseCodePill } from "@/components/CourseCodePill";
import { formatDeadlineDateSummary } from "@/lib/filters";
import type { Course, MySubmission } from "@/types/cs2do";

interface MySubmissionsProps {
  submissions: MySubmission[];
  courses: Course[];
  onEdit: (submission: MySubmission) => void;
  onDelete: (submission: MySubmission) => void;
  onRepost: (submission: MySubmission) => void;
  onDismiss: (submission: MySubmission) => void;
}

const BUTTON_CLASS =
  "inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-hairline bg-surface-solid px-3 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98] sm:min-h-8";

/** The student's own posts that are waiting for review or were not approved. */
export function MySubmissions({
  submissions,
  courses,
  onEdit,
  onDelete,
  onRepost,
  onDismiss,
}: MySubmissionsProps) {
  if (submissions.length === 0) return null;

  return (
    <section aria-labelledby="my-submissions-heading" className="space-y-2.5">
      <h2
        id="my-submissions-heading"
        className="font-serif-display text-[17px] font-semibold tracking-tight text-ink"
      >
        Your posts
      </h2>

      <ul className="divide-y divide-hairline overflow-hidden rounded-[6px] border border-hairline bg-surface">
        {submissions.map((item) => {
          const course = courses.find((c) => c.id === item.course_id) ?? null;
          const isPending = item.status === "pending";

          return (
            <li
              key={item.id}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    isPending ? "text-warning-ink" : "text-accent"
                  }`}
                >
                  {isPending ? (
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    {isPending ? "Waiting for review" : "Not approved"}
                  </span>
                </div>

                <div className="flex min-w-0 items-start gap-2">
                  <CourseCodePill course={course} className="text-xs" />
                  <span className="min-w-0 break-words text-sm font-medium text-ink">
                    {item.title}
                  </span>
                </div>

                <p className="font-mono-tabular text-xs text-ink-muted">
                  {formatDeadlineDateSummary(item)}
                </p>

                {!isPending && (
                  <p className="break-words text-[13px] text-ink">
                    {item.rejection_reason ? (
                      <>
                        <span className="font-semibold">Reason:</span>{" "}
                        {item.rejection_reason}
                      </>
                    ) : (
                      "No reason was given. Ask a Moderator if you're unsure."
                    )}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {isPending ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      className={BUTTON_CLASS}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      aria-label={`Delete ${item.title}`}
                      className={BUTTON_CLASS}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onRepost(item)}
                      aria-label={`Fix and repost ${item.title}`}
                      className={BUTTON_CLASS}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Fix and repost</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismiss(item)}
                      aria-label={`Dismiss ${item.title}`}
                      className={BUTTON_CLASS}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Dismiss</span>
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
