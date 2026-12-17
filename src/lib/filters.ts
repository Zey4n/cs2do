import type {
  CategoryFilter,
  Course,
  GcTrackScope,
  PublicDeadline,
  Track,
  TrackTab,
  UserCourseEnrollment,
  UserProfile,
  UserRole,
} from "@/types/cs2do";

export const PRESTIGE_AUTO_APPROVE_THRESHOLD = 30;
export const PRESTIGE_APPROVE_DELTA = 10;
export const PRESTIGE_REJECT_DELTA = -15;
export const MAX_PENDING_PER_USER = 5;

export const MANILA_TZ = "Asia/Manila";

export function isUserTrusted(profile: UserProfile | null | undefined): boolean {
  if (!profile) return false;
  return (
    profile.role === "admin" ||
    profile.role === "block_rep" ||
    profile.manual_trusted ||
    profile.prestige_score >= PRESTIGE_AUTO_APPROVE_THRESHOLD
  );
}

export function isModerator(profile: UserProfile | null | undefined): boolean {
  if (!profile) return false;
  return profile.role === "admin" || profile.role === "block_rep";
}

export function isAdmin(profile: UserProfile | null | undefined): boolean {
  if (!profile) return false;
  return profile.role === "admin";
}

export function getSafeExternalUrl(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getGreetingFirstName(
  profile: Pick<UserProfile, "first_name" | "display_name"> | null | undefined
): string {
  if (!profile) return "there";
  const preferred = profile.first_name?.trim();
  if (preferred) return preferred;
  const full = profile.display_name.trim().replace(/\s+/g, " ");
  if (!full) return "there";
  const withoutSurname = full.replace(/\s+\S+$/, "").trim();
  const withoutMiddleInitial = withoutSurname
    .replace(/\s+[A-Za-z]\.?$/, "")
    .trim();
  return withoutMiddleInitial || withoutSurname || full;
}

function normalizeSectionToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^lab\s+/, "")
    .replace(/\s+/g, " ");
}

export function matchesUserSection(
  deadlineSection: string | null | undefined,
  userSection: string | null | undefined
): boolean {
  if (!userSection || userSection.trim().length === 0) return true;
  if (!deadlineSection || deadlineSection.trim().length === 0) return true;

  const d = deadlineSection.trim().toLowerCase();
  if (
    d === "lec" ||
    d === "lecture" ||
    d === "all" ||
    d === "both" ||
    d === "general" ||
    d.startsWith("lec ")
  ) {
    return true;
  }

  return normalizeSectionToken(d) === normalizeSectionToken(userSection);
}

export function matchesTrackTab(
  itemTrack: Track,
  activeTab: GcTrackScope | TrackTab,
  sharedOnly = false
): boolean {
  if (activeTab === "all" || activeTab === "my") {
    return sharedOnly ? itemTrack === "both" : true;
  }
  return itemTrack === activeTab || itemTrack === "both";
}

export interface DeadlineFilterState {
  trackTab: TrackTab;
  sharedOnly: boolean;
  courseId: string | "all";
  category: CategoryFilter;
  searchQuery: string;
  includeUpmCalendar?: boolean;
  includeHolidays?: boolean;
}

export function filterCoursesForTab(
  courses: Course[],
  activeTab: TrackTab,
  sharedOnly = false,
  userCourses: UserCourseEnrollment[] = []
): Course[] {
  const enrolledIds = new Set(userCourses.map((uc) => uc.course_id));
  return courses
    .filter((c) => {
      if (!c.is_active) return false;
      if (activeTab === "my" && enrolledIds.size > 0) {
        return enrolledIds.has(c.id);
      }
      return matchesTrackTab(c.track, activeTab, sharedOnly);
    })
    .sort((a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code));
}

export function filterDeadlines(
  deadlines: PublicDeadline[],
  courses: Course[],
  filters: DeadlineFilterState,
  userCourses: UserCourseEnrollment[] = []
): PublicDeadline[] {
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const enrollmentByCourseId = new Map(
    userCourses.map((uc) => [uc.course_id, uc])
  );
  const q = filters.searchQuery.trim().toLowerCase();

  return deadlines
    .filter((d) => {
      if (filters.trackTab === "my" && enrollmentByCourseId.size > 0) {
        if (d.course_id !== null) {
          const enrollment = enrollmentByCourseId.get(d.course_id);
          if (!enrollment) return false;
          if (!matchesUserSection(d.section_label, enrollment.section_label)) {
            return false;
          }
        }
      } else if (!matchesTrackTab(d.track, filters.trackTab, filters.sharedOnly)) {
        return false;
      }
      if (filters.courseId !== "all") {
        if (filters.courseId === "campus") {
          if (d.course_id !== null) return false;
        } else if (d.course_id !== filters.courseId) {
          return false;
        }
      }
      if (filters.category !== "all") {
        const isUpmCalItem =
          d.category === "academic" || d.category === "suspension";
        const isHolidayItem = d.category === "holiday";
        const courseUnfilteredOrCampus =
          filters.courseId === "all" || filters.courseId === "campus";

        if (filters.category === "exams_deadlines") {
          const isCourseItem =
            d.category === "exam" ||
            d.category === "task" ||
            d.category === "activity";
          const allowedByToggle =
            courseUnfilteredOrCampus &&
            ((filters.includeUpmCalendar && isUpmCalItem) ||
              (filters.includeHolidays && isHolidayItem));
          if (!isCourseItem && !allowedByToggle) {
            return false;
          }
        } else if (filters.category === "task") {
          const isTaskItem = d.category === "task" || d.category === "activity";
          const allowedByToggle =
            courseUnfilteredOrCampus &&
            ((filters.includeUpmCalendar && isUpmCalItem) ||
              (filters.includeHolidays && isHolidayItem));
          if (!isTaskItem && !allowedByToggle) return false;
        } else if (filters.category === "exam") {
          const allowedByToggle =
            courseUnfilteredOrCampus &&
            ((filters.includeUpmCalendar && isUpmCalItem) ||
              (filters.includeHolidays && isHolidayItem));
          if (d.category !== "exam" && !allowedByToggle) return false;
        } else if (filters.category === "academic") {
          if (!isUpmCalItem) {
            return false;
          }
        } else if (d.category !== filters.category) {
          return false;
        }
      }
      if (q.length > 0) {
        const course = d.course_id ? courseById.get(d.course_id) : null;
        const haystack = [
          d.title,
          d.group_label ?? "",
          d.section_label ?? "",
          d.description ?? "",
          d.custom_date_text ?? "",
          course?.code ?? "",
          course?.nickname ?? "",
          course?.title ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort(compareDeadlinesChronologically);
}

export function compareDeadlinesChronologically(
  a: Pick<PublicDeadline, "date_precision" | "start_at" | "title">,
  b: Pick<PublicDeadline, "date_precision" | "start_at" | "title">
): number {
  if (a.date_precision === "tba" && b.date_precision !== "tba") return 1;
  if (b.date_precision === "tba" && a.date_precision !== "tba") return -1;
  if (!a.start_at && !b.start_at) return a.title.localeCompare(b.title);
  if (!a.start_at) return 1;
  if (!b.start_at) return -1;
  const diff = new Date(a.start_at).getTime() - new Date(b.start_at).getTime();
  return diff !== 0 ? diff : a.title.localeCompare(b.title);
}

/**
 * Returns YYYY-MM-DD in Asia/Manila for any ISO timestamp or Date.
 */
export function getManilaDateKey(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: MANILA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const y = parts.find((p) => p.type === "year")?.value ?? "2027";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export function formatManilaDate(
  input: string | Date,
  options: { shortMonth?: boolean; includeWeekday?: boolean; includeYear?: boolean } = {}
): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const fmt: Intl.DateTimeFormatOptions = {
    timeZone: MANILA_TZ,
    month: options.shortMonth ? "short" : "long",
    day: "numeric",
  };
  if (options.includeYear !== false) {
    fmt.year = "numeric";
  }
  if (options.includeWeekday) {
    fmt.weekday = "short";
  }
  return new Intl.DateTimeFormat("en-US", fmt).format(date);
}

export function formatManilaTime(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(":00 ", "")
    .replace(" AM", "am")
    .replace(" PM", "pm");
}

export function formatDeadlineDateSummary(
  deadline: Pick<
    PublicDeadline,
    "date_precision" | "start_at" | "end_at" | "is_all_day" | "custom_date_text"
  >
): string {
  if (deadline.custom_date_text && deadline.custom_date_text.trim().length > 0) {
    return deadline.custom_date_text.trim();
  }
  if (deadline.date_precision === "tba" || !deadline.start_at) {
    return "Date TBA";
  }

  const startFormatted = formatManilaDate(deadline.start_at, {
    shortMonth: true,
    includeWeekday: true,
    includeYear: true,
  });

  if (deadline.date_precision === "approximate") {
    return `Around ${formatManilaDate(deadline.start_at, {
      shortMonth: false,
      includeYear: true,
    })}`;
  }

  if (deadline.date_precision === "range" && deadline.end_at) {
    const startKey = getManilaDateKey(deadline.start_at);
    const endKey = getManilaDateKey(deadline.end_at);
    if (startKey === endKey) {
      if (deadline.is_all_day) return startFormatted;
      return `${startFormatted}, ${formatManilaTime(deadline.start_at)}–${formatManilaTime(deadline.end_at)}`;
    }
    const startParts = startKey.split("-");
    const endParts = endKey.split("-");
    if (startParts[0] === endParts[0] && startParts[1] === endParts[1]) {
      const monthName = new Intl.DateTimeFormat("en-US", {
        timeZone: MANILA_TZ,
        month: "short",
      }).format(new Date(deadline.start_at));
      return `${monthName} ${Number(startParts[2])}–${Number(endParts[2])}, ${startParts[0]}`;
    }
    const startShort = formatManilaDate(deadline.start_at, {
      shortMonth: true,
      includeYear: false,
    });
    const endShort = formatManilaDate(deadline.end_at, {
      shortMonth: true,
      includeYear: true,
    });
    return `${startShort} – ${endShort}`;
  }

  if (deadline.is_all_day) {
    return startFormatted;
  }

  const timeStr = formatManilaTime(deadline.start_at);
  if (deadline.end_at) {
    return `${startFormatted}, ${timeStr}–${formatManilaTime(deadline.end_at)}`;
  }
  return `${startFormatted}, ${timeStr}`;
}

function formatMonthDayLong(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    month: "long",
    day: "numeric",
  }).format(date);
}

function formatMonthDayWeekdayLong(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const monthDay = formatMonthDayLong(date);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    weekday: "long",
  }).format(date);
  return `${monthDay}, ${weekday}`;
}

function formatCompactTime(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(":00", "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

export function formatListRowDate(
  deadline: Pick<
    PublicDeadline,
    "date_precision" | "start_at" | "end_at" | "custom_date_text"
  >
): string {
  if (deadline.custom_date_text && deadline.custom_date_text.trim().length > 0) {
    return deadline.custom_date_text.trim();
  }
  if (deadline.date_precision === "tba" || !deadline.start_at) {
    return "Date TBA";
  }
  if (deadline.date_precision === "approximate") {
    return `Around ${formatMonthDayLong(deadline.start_at)}`;
  }
  if (deadline.date_precision === "range" && deadline.end_at) {
    const startKey = getManilaDateKey(deadline.start_at);
    const endKey = getManilaDateKey(deadline.end_at);
    if (startKey === endKey) {
      return formatMonthDayWeekdayLong(deadline.start_at);
    }
    const startParts = startKey.split("-");
    const endParts = endKey.split("-");
    if (startParts[0] === endParts[0] && startParts[1] === endParts[1]) {
      const fullMonth = new Intl.DateTimeFormat("en-US", {
        timeZone: MANILA_TZ,
        month: "long",
      }).format(new Date(deadline.start_at));
      return `${fullMonth} ${Number(startParts[2])}–${Number(endParts[2])}`;
    }
    return `${formatMonthDayLong(deadline.start_at)} – ${formatMonthDayLong(deadline.end_at)}`;
  }
  return formatMonthDayWeekdayLong(deadline.start_at);
}

function formatMonthDayShort(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatMonthDayWeekdayShort(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const monthDay = formatMonthDayShort(date);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    weekday: "short",
  }).format(date);
  return `${monthDay}, ${weekday}`;
}

export function formatMobileRowDate(
  deadline: Pick<
    PublicDeadline,
    "date_precision" | "start_at" | "end_at" | "custom_date_text"
  >
): string {
  if (deadline.custom_date_text && deadline.custom_date_text.trim().length > 0) {
    return deadline.custom_date_text.trim();
  }
  if (deadline.date_precision === "tba" || !deadline.start_at) {
    return "Date TBA";
  }
  if (deadline.date_precision === "approximate") {
    return `~${formatMonthDayShort(deadline.start_at)}`;
  }
  if (deadline.date_precision === "range" && deadline.end_at) {
    const startKey = getManilaDateKey(deadline.start_at);
    const endKey = getManilaDateKey(deadline.end_at);
    if (startKey === endKey) {
      return formatMonthDayWeekdayShort(deadline.start_at);
    }
    const startParts = startKey.split("-");
    const endParts = endKey.split("-");
    if (startParts[0] === endParts[0] && startParts[1] === endParts[1]) {
      const shortMonth = new Intl.DateTimeFormat("en-US", {
        timeZone: MANILA_TZ,
        month: "short",
      }).format(new Date(deadline.start_at));
      return `${shortMonth} ${Number(startParts[2])}–${Number(endParts[2])}`;
    }
    return `${formatMonthDayShort(deadline.start_at)}–${formatMonthDayShort(deadline.end_at)}`;
  }
  return formatMonthDayWeekdayShort(deadline.start_at);
}

export function formatListRowTime(
  deadline: Pick<
    PublicDeadline,
    "date_precision" | "start_at" | "end_at" | "is_all_day" | "custom_date_text"
  >
): string | null {
  if (deadline.custom_date_text && deadline.custom_date_text.trim().length > 0) {
    return null;
  }
  if (
    deadline.is_all_day ||
    deadline.date_precision === "tba" ||
    deadline.date_precision === "approximate" ||
    !deadline.start_at
  ) {
    return null;
  }
  if (
    deadline.end_at &&
    getManilaDateKey(deadline.start_at) === getManilaDateKey(deadline.end_at)
  ) {
    return `${formatCompactTime(deadline.start_at)}–${formatCompactTime(deadline.end_at)}`;
  }
  return formatCompactTime(deadline.start_at);
}

export function formatRequirementTitle(
  title: string,
  sectionLabel: string | null | undefined
): string {
  const cleanTitle = title.trim();
  const cleanSection = sectionLabel?.trim();
  if (!cleanSection) return cleanTitle;

  const prefix = cleanSection.toUpperCase();
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (cleanTitle.toUpperCase() === prefix) {
    return prefix;
  }
  const match = cleanTitle.match(
    new RegExp(`^${escaped}(?:\\s*[-–—:·]\\s*|\\s+)(.+)$`, "i")
  );
  if (match && match[1]) {
    return `${prefix} - ${match[1].trim()}`;
  }
  return `${prefix} - ${cleanTitle}`;
}

export type UrgencyBucket =
  | "Urgent / Today"
  | "This Week"
  | "Next Week"
  | "Upcoming"
  | "Date TBA"
  | "Past";

export interface GroupedDeadlines {
  bucket: UrgencyBucket;
  items: PublicDeadline[];
}

/**
 * Groups deadlines into urgency buckets using Monday–Sunday calendar weeks in PHT.
 * Start of week: Monday, Last day of week: Sunday.
 */
export function groupDeadlinesByUrgency(
  deadlines: PublicDeadline[],
  referenceDate: Date = new Date()
): GroupedDeadlines[] {
  const refKey = getManilaDateKey(referenceDate);
  const refMidnight = new Date(`${refKey}T00:00:00+08:00`).getTime();
  const dayMs = 86_400_000;

  // Calendar week boundaries in PHT: Start of week = Monday (0), Last day = Sunday (6)
  const [refYear, refMonth, refDay] = refKey.split("-").map(Number);
  const weekdayMon0 =
    (new Date(Date.UTC(refYear, refMonth - 1, refDay)).getUTCDay() + 6) % 7;
  const thisWeekEndMs = refMidnight + (6 - weekdayMon0) * dayMs;
  const nextWeekEndMs = thisWeekEndMs + 7 * dayMs;

  const buckets: Record<UrgencyBucket, PublicDeadline[]> = {
    "Urgent / Today": [],
    "This Week": [],
    "Next Week": [],
    Upcoming: [],
    "Date TBA": [],
    Past: [],
  };

  for (const item of deadlines) {
    if (item.date_precision === "tba" || !item.start_at) {
      buckets["Date TBA"].push(item);
      continue;
    }

    const startKey = getManilaDateKey(item.start_at);
    const endKey = item.end_at ? getManilaDateKey(item.end_at) : startKey;
    const startMs = new Date(`${startKey}T00:00:00+08:00`).getTime();
    const endMs = new Date(`${endKey}T00:00:00+08:00`).getTime();

    if (endMs < refMidnight) {
      buckets.Past.push(item);
      continue;
    }

    const diffDays = Math.round((startMs - refMidnight) / dayMs);
    if (diffDays <= 1) {
      buckets["Urgent / Today"].push(item);
    } else if (startMs <= thisWeekEndMs) {
      buckets["This Week"].push(item);
    } else if (startMs <= nextWeekEndMs) {
      buckets["Next Week"].push(item);
    } else {
      buckets.Upcoming.push(item);
    }
  }

  const order: UrgencyBucket[] = [
    "Urgent / Today",
    "This Week",
    "Next Week",
    "Upcoming",
    "Date TBA",
    "Past",
  ];

  return order
    .filter((bucket) => buckets[bucket].length > 0)
    .map((bucket) => ({
      bucket,
      items: buckets[bucket].sort(compareDeadlinesChronologically),
    }));
}

export function getTrackLabel(track: Track): string {
  if (track === "statcomp") return "StatComp";
  if (track === "hi") return "HI";
  return "Shared";
}

export function getRoleLabel(role: UserRole): string {
  if (role === "admin") return "Admin";
  if (role === "block_rep") return "Moderator";
  return "User";
}

export function formatRelativeCountdown(
  deadline: Pick<PublicDeadline, "date_precision" | "start_at" | "end_at" | "is_all_day">,
  referenceDate: Date = new Date()
): { label: string; isImminent: boolean } | null {
  if (deadline.date_precision === "tba" || !deadline.start_at) return null;

  const targetMs = new Date(deadline.start_at).getTime();
  const refMs = referenceDate.getTime();
  if (Number.isNaN(targetMs)) return null;

  const startKey = getManilaDateKey(deadline.start_at);
  const refKey = getManilaDateKey(referenceDate);

  if (startKey === refKey && deadline.is_all_day) {
    return { label: "(today)", isImminent: true };
  }

  const diffMs = targetMs - refMs;
  if (diffMs <= 0) {
    if (deadline.end_at) {
      const endMs = new Date(deadline.end_at).getTime();
      if (endMs > refMs) {
        return { label: "(ongoing)", isImminent: true };
      }
    }
    return null;
  }

  const minutes = Math.ceil(diffMs / 60_000);
  if (minutes < 60) {
    return {
      label: minutes === 1 ? "(in 1 min)" : `(in ${minutes} mins)`,
      isImminent: true,
    };
  }

  const hours = Math.ceil(diffMs / 3_600_000);
  if (hours <= 24) {
    return {
      label: hours === 1 ? "(in 1 hr)" : `(in ${hours} hrs)`,
      isImminent: true,
    };
  }

  const refMidnight = new Date(`${refKey}T00:00:00+08:00`).getTime();
  const startMidnight = new Date(`${startKey}T00:00:00+08:00`).getTime();
  const diffDays = Math.round((startMidnight - refMidnight) / 86_400_000);

  if (diffDays <= 1) {
    return { label: "(tomorrow)", isImminent: true };
  }

  return { label: `(in ${diffDays} days)`, isImminent: false };
}

export function formatEntryTimestamp(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const datePart = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return `${datePart} · ${timePart}`;
}
