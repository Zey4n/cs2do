import type { Deadline, MySubmission } from "@/types/cs2do";

export const MAX_REJECTION_REASON_LENGTH = 300;

export const REJECTION_REASON_PRESETS = [
  "Wrong date or time",
  "Already on the board",
  "Not enough details",
  "Not a class requirement",
];

/** Rejected posts stop showing after this many days. */
const REJECTED_VISIBLE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type MySubmissionRow = Omit<
  Deadline,
  "created_by" | "reviewed_by" | "last_edit_anonymous" | "update_history"
>;

/**
 * The signed-in student's own posts that are not on the board: waiting for
 * review first, then recently rejected ones, newest first.
 */
export function buildMySubmissions(
  rows: MySubmissionRow[],
  now: Date = new Date()
): MySubmission[] {
  const oldestRejection = now.getTime() - REJECTED_VISIBLE_DAYS * DAY_MS;

  return rows
    .flatMap((row): MySubmission[] => {
      if (row.status === "approved") return [];
      if (
        row.status === "rejected" &&
        Date.parse(row.reviewed_at ?? row.updated_at) < oldestRejection
      ) {
        return [];
      }
      return [
        {
          id: row.id,
          semester_id: row.semester_id,
          course_id: row.course_id,
          title: row.title,
          group_label: row.group_label,
          section_label: row.section_label,
          description: row.description,
          category: row.category,
          track: row.track,
          date_precision: row.date_precision,
          start_at: row.start_at,
          end_at: row.end_at,
          is_all_day: row.is_all_day,
          custom_date_text: row.custom_date_text,
          reference_url: row.reference_url,
          is_anonymous: row.is_anonymous,
          created_at: row.created_at,
          updated_at: row.updated_at,
          author_display_name: "You",
          author_avatar_url: null,
          status: row.status,
          rejection_reason: row.rejection_reason,
          reviewed_at: row.reviewed_at,
        },
      ];
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
      return Date.parse(b.created_at) - Date.parse(a.created_at);
    });
}
