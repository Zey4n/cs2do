import {
  MANILA_TZ,
  formatDeadlineDateSummary,
  formatRequirementTitle,
  getManilaDateKey,
  matchesTrackTab,
  matchesUserSection,
} from "@/lib/filters";
import type {
  Course,
  PublicDeadline,
  UserCourseEnrollment,
  UserProfile,
} from "@/types/cs2do";

export const NOTIFICATION_WINDOW_DAYS = 30;
export const NOTIFICATION_MAX_ITEMS = 30;

export type NotificationKind = "added" | "schedule_updated";

export interface ScheduleChangeDiff {
  from: string | null;
  to: string | null;
}

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  timestamp: string;
  timestampMs: number;
  actorName: string;
  targetLabel: string;
  scheduleNoun: "deadline" | "schedule";
  scheduleChange: ScheduleChangeDiff | null;
  currentDueSummary: string;
  course: Course | null;
  deadline: PublicDeadline;
}

const SCHEDULE_DIFF_LINE_RE = /^Updated schedule from (.+?) to (.+)$/i;
const LEGACY_SCHEDULE_SUMMARY_RE =
  /^Updated\s+(?:[a-z]+,\s*)*schedule(?:,\s*[a-z]+)*$/i;

const MANILA_NOTIF_TIME_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const MANILA_NOTIF_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  month: "short",
  day: "numeric",
});

/**
 * Extracts only schedule/deadline changes from an update_history summary.
 * Returns null for edits that only touched title, notes, section, category,
 * track, or reference link.
 */
export function extractScheduleChange(
  summary: string | null | undefined
): ScheduleChangeDiff | null {
  if (!summary) return null;
  const lines = summary
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const diffMatch = line.match(SCHEDULE_DIFF_LINE_RE);
    if (diffMatch && diffMatch[1] && diffMatch[2]) {
      return {
        from: diffMatch[1].trim(),
        to: diffMatch[2].trim(),
      };
    }
  }

  for (const line of lines) {
    if (LEGACY_SCHEDULE_SUMMARY_RE.test(line)) {
      return { from: null, to: null };
    }
  }

  return null;
}

function isCourseworkDeadline(
  d: Pick<PublicDeadline, "course_id" | "category">
): boolean {
  return (
    d.course_id !== null &&
    (d.category === "exam" ||
      d.category === "task" ||
      d.category === "activity")
  );
}

/**
 * Filters deadlines for the notification feed (coursework only — excludes UPM
 * Calendar, suspensions, and holidays):
 * - Logged out: all tracks.
 * - Logged in with enrolled subjects: enrolled subjects (matching section).
 * - Logged in without enrolled subjects: falls back to user's track.
 */
export function filterDeadlinesForNotifications(
  deadlines: PublicDeadline[],
  currentUser: Pick<UserProfile, "track"> | null | undefined,
  userCourses: UserCourseEnrollment[] = []
): PublicDeadline[] {
  const courseDeadlines = deadlines.filter(isCourseworkDeadline);

  if (!currentUser) {
    return courseDeadlines;
  }

  if (userCourses.length > 0) {
    const enrollmentByCourseId = new Map(
      userCourses.map((uc) => [uc.course_id, uc])
    );
    return courseDeadlines.filter((d) => {
      if (d.course_id === null) return false;
      const enrollment = enrollmentByCourseId.get(d.course_id);
      if (!enrollment) return false;
      return matchesUserSection(d.section_label, enrollment.section_label);
    });
  }

  const trackTab = currentUser.track === "both" ? "all" : currentUser.track;
  return courseDeadlines.filter((d) => matchesTrackTab(d.track, trackTab, false));
}

export function formatNotificationTarget(
  deadline: Pick<PublicDeadline, "title" | "section_label">,
  course: Pick<Course, "code"> | null
): string {
  if (course) {
    return `${course.code} ${formatRequirementTitle(
      deadline.title,
      deadline.section_label
    )}`;
  }
  return deadline.title.trim();
}

export interface BuildNotificationFeedInput {
  deadlines: PublicDeadline[];
  courses: Course[];
  currentUser: Pick<UserProfile, "track"> | null | undefined;
  userCourses: UserCourseEnrollment[];
  now?: Date;
  windowDays?: number;
  maxItems?: number;
}

export function buildNotificationFeed({
  deadlines,
  courses,
  currentUser,
  userCourses,
  now = new Date(),
  windowDays = NOTIFICATION_WINDOW_DAYS,
  maxItems = NOTIFICATION_MAX_ITEMS,
}: BuildNotificationFeedInput): NotificationItem[] {
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const scopedDeadlines = filterDeadlinesForNotifications(
    deadlines,
    currentUser,
    userCourses
  );
  const cutoffMs = now.getTime() - windowDays * 86_400_000;
  const items: NotificationItem[] = [];

  for (const deadline of scopedDeadlines) {
    const course = deadline.course_id
      ? courseById.get(deadline.course_id) ?? null
      : null;
    const targetLabel = formatNotificationTarget(deadline, course);
    const scheduleNoun: "deadline" | "schedule" =
      deadline.category === "task" || deadline.category === "activity"
        ? "deadline"
        : "schedule";
    const currentDueSummary = formatDeadlineDateSummary(deadline);

    const createdMs = Date.parse(deadline.created_at);
    if (Number.isFinite(createdMs) && createdMs >= cutoffMs) {
      items.push({
        id: `added:${deadline.id}`,
        kind: "added",
        timestamp: deadline.created_at,
        timestampMs: createdMs,
        actorName: deadline.author_display_name?.trim() || "Blockmate",
        targetLabel,
        scheduleNoun,
        scheduleChange: null,
        currentDueSummary,
        course,
        deadline,
      });
    }

    const history = deadline.update_history ?? [];
    for (let idx = 0; idx < history.length; idx++) {
      const entry = history[idx];
      if (!entry) continue;
      const scheduleChange = extractScheduleChange(entry.summary);
      if (!scheduleChange) continue;
      const updatedMs = Date.parse(entry.updated_at);
      if (!Number.isFinite(updatedMs) || updatedMs < cutoffMs) continue;

      items.push({
        id: `sched:${deadline.id}:${idx}:${entry.updated_at}`,
        kind: "schedule_updated",
        timestamp: entry.updated_at,
        timestampMs: updatedMs,
        actorName: entry.updated_by_name?.trim() || "Blockmate",
        targetLabel,
        scheduleNoun,
        scheduleChange,
        currentDueSummary,
        course,
        deadline,
      });
    }
  }

  items.sort((a, b) => {
    if (b.timestampMs !== a.timestampMs) return b.timestampMs - a.timestampMs;
    if (a.kind !== b.kind) return a.kind === "schedule_updated" ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  return items.slice(0, maxItems);
}

export function countUnreadNotifications(
  items: Pick<NotificationItem, "timestampMs">[],
  seenAtIso: string | null | undefined,
  isLoggedIn: boolean
): number {
  if (!isLoggedIn) return 0;
  const parsed = seenAtIso ? Date.parse(seenAtIso) : 0;
  const seenMs = Number.isFinite(parsed) ? parsed : 0;

  let count = 0;
  for (const item of items) {
    if (item.timestampMs > seenMs) {
      count += 1;
    }
  }
  return count;
}

export function formatNotificationRelativeTime(
  iso: string,
  now: Date = new Date()
): string {
  const date = new Date(iso);
  const ts = date.getTime();
  if (!Number.isFinite(ts)) return "—";

  const diffMs = now.getTime() - ts;
  if (diffMs < 60_000) return "Just now";

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 24) return `${hours}h ago`;

  const nowKey = getManilaDateKey(now);
  const dateKey = getManilaDateKey(date);
  const yesterdayKey = getManilaDateKey(new Date(now.getTime() - 86_400_000));
  const timePart = MANILA_NOTIF_TIME_FMT.format(date);

  if (dateKey === yesterdayKey && dateKey !== nowKey) {
    return `Yesterday · ${timePart}`;
  }

  const datePart = MANILA_NOTIF_DATE_FMT.format(date);
  return `${datePart} · ${timePart}`;
}

export function getNotificationScopeLabel(
  currentUser: Pick<UserProfile, "track"> | null | undefined,
  userCourses: UserCourseEnrollment[] = []
): string {
  if (!currentUser) return "All Tracks";
  if (userCourses.length > 0) return "My Subjects";
  if (currentUser.track === "statcomp") {
    return "Statistical Computing";
  }
  if (currentUser.track === "hi") {
    return "Health Informatics";
  }
  return "All Tracks";
}
