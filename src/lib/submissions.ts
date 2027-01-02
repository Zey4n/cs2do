import { getManilaDateKey } from "@/lib/filters";
import type {
  Deadline,
  MySubmission,
  PossibleDuplicate,
  PublicDeadline,
} from "@/types/cs2do";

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

/** The same title this many days apart can still be one post with a wrong date. */
const DUPLICATE_TITLE_DAYS = 14;
const MAX_DUPLICATES_SHOWN = 3;

const normalizeTitle = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Approved posts that may already cover a pending one: same subject, and either
 * due the same day or named the same. Posts for two different sections, such as
 * Lab 1A and Lab 1B, are never duplicates.
 */
export function findPossibleDuplicates(
  post: Pick<
    Deadline,
    "id" | "course_id" | "title" | "section_label" | "start_at"
  >,
  approved: Array<PossibleDuplicate & Pick<PublicDeadline, "course_id">>
): PossibleDuplicate[] {
  const title = normalizeTitle(post.title);
  const section = post.section_label?.trim().toLowerCase();

  return approved
    .filter((other) => {
      if (other.id === post.id || other.course_id !== post.course_id) {
        return false;
      }
      const otherSection = other.section_label?.trim().toLowerCase();
      if (section && otherSection && section !== otherSection) return false;

      const sameTitle = normalizeTitle(other.title) === title;
      if (!post.start_at || !other.start_at) return sameTitle;
      if (
        post.course_id &&
        getManilaDateKey(post.start_at) === getManilaDateKey(other.start_at)
      ) {
        return true;
      }
      const gapMs = Math.abs(
        Date.parse(post.start_at) - Date.parse(other.start_at)
      );
      return sameTitle && gapMs <= DUPLICATE_TITLE_DAYS * DAY_MS;
    })
    .slice(0, MAX_DUPLICATES_SHOWN)
    .map((other) => ({
      id: other.id,
      title: other.title,
      section_label: other.section_label,
      date_precision: other.date_precision,
      start_at: other.start_at,
      end_at: other.end_at,
      is_all_day: other.is_all_day,
      custom_date_text: other.custom_date_text,
    }));
}
