import {
  MANILA_TZ,
  compareDeadlinesChronologically,
  formatManilaDate,
  formatManilaTime,
  getManilaDateKey,
  matchesTrackTab,
} from "@/lib/filters";
import type { Course, GcFormatOptions, GcTimeframe, PublicDeadline } from "@/types/cs2do";

/**
 * Converts ASCII letters A-Z into Squared Latin Capital Letters (🄰-🅉)
 * matching Steph's GC formatting style: CMSC 123 -> 🄲🄼🅂🄲 123.
 */
export function toSquaredUnicode(input: string): string {
  return input.replace(/[A-Za-z]/g, (ch) => {
    const code = ch.toUpperCase().charCodeAt(0) - 65;
    return String.fromCodePoint(0x1f130 + code);
  });
}

const MANILA_HOUR_24_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  hour: "numeric",
  hour12: false,
});

const MANILA_TIMESTAMP_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const MANILA_MONTH_LONG_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  month: "long",
});

export function getManilaGreeting(date: Date = new Date()): string {
  const hourStr = MANILA_HOUR_24_FMT.format(date);
  const hour = Number(hourStr) % 24;
  if (hour < 12) return "Good morning!";
  if (hour < 18) return "Good afternoon!";
  return "Good evening!";
}

export function formatManilaTimestamp(date: Date = new Date()): string {
  const formatted = MANILA_TIMESTAMP_FMT.format(date);
  return `${formatted} PHT`;
}

export function filterDeadlinesByTimeframe(
  deadlines: PublicDeadline[],
  timeframe: GcTimeframe,
  referenceDate: Date = new Date()
): PublicDeadline[] {
  const refKey = getManilaDateKey(referenceDate);
  const refStart = new Date(`${refKey}T00:00:00+08:00`).getTime();
  const dayMs = 86_400_000;

  return deadlines.filter((d) => {
    if (d.date_precision === "tba" || !d.start_at) {
      return timeframe === "all_upcoming";
    }
    const startKey = getManilaDateKey(d.start_at);
    const endKey = d.end_at ? getManilaDateKey(d.end_at) : startKey;
    const startMs = new Date(`${startKey}T00:00:00+08:00`).getTime();
    const endMs = new Date(`${endKey}T00:00:00+08:00`).getTime();

    if (endMs < refStart) return false;

    if (timeframe === "all_upcoming") return true;
    if (timeframe === "next_7_days") return startMs <= refStart + 7 * dayMs;
    if (timeframe === "next_14_days") return startMs <= refStart + 14 * dayMs;
    if (timeframe === "this_month") {
      return startKey.slice(0, 7) === refKey.slice(0, 7);
    }
    return true;
  });
}

function formatStephDateValue(deadline: PublicDeadline): string {
  if (deadline.custom_date_text && deadline.custom_date_text.trim().length > 0) {
    return deadline.custom_date_text.trim();
  }
  if (deadline.date_precision === "tba" || !deadline.start_at) {
    return "Date TBA";
  }

  if (deadline.date_precision === "approximate") {
    return `Around ${formatManilaDate(deadline.start_at, {
      shortMonth: false,
      includeYear: true,
    })}`;
  }

  if (deadline.date_precision === "range" && deadline.end_at) {
    const startKey = getManilaDateKey(deadline.start_at);
    const endKey = getManilaDateKey(deadline.end_at);
    const [sy, sm, sd] = startKey.split("-");
    const [ey, em, ed] = endKey.split("-");

    if (startKey === endKey) {
      const base = formatManilaDate(deadline.start_at, {
        shortMonth: false,
        includeYear: true,
      });
      if (deadline.is_all_day) return base;
      return `${base}, ${formatManilaTime(deadline.start_at)}-${formatManilaTime(deadline.end_at)}`;
    }

    if (sy === ey && sm === em) {
      const monthName = MANILA_MONTH_LONG_FMT.format(new Date(deadline.start_at));
      return `${monthName} ${Number(sd)} to ${Number(ed)}, ${sy}`;
    }

    const startPart = formatManilaDate(deadline.start_at, {
      shortMonth: true,
      includeYear: false,
    });
    const endPart = formatManilaDate(deadline.end_at, {
      shortMonth: true,
      includeYear: true,
    });
    return `${startPart} to ${endPart}`;
  }

  const baseDate = formatManilaDate(deadline.start_at, {
    shortMonth: false,
    includeYear: true,
  });
  if (deadline.is_all_day) return baseDate;

  const timeStart = formatManilaTime(deadline.start_at);
  if (deadline.end_at) {
    return `${baseDate}, ${timeStart}-${formatManilaTime(deadline.end_at)}`;
  }
  return `${baseDate}, ${timeStart}`;
}

function formatCourseHeader(
  course: Course,
  options: GcFormatOptions
): string {
  const parts = course.code.trim().split(/\s+/);
  const squaredPrefix = toSquaredUnicode(parts[0] ?? course.code);
  const remainder = parts.slice(1).join(" ");
  const codeText = remainder ? `${squaredPrefix} ${remainder}` : squaredPrefix;
  const trackTag =
    options.trackScope === "all" && options.annotateTracksInCombined && course.track !== "both"
      ? ` [${course.track === "statcomp" ? "StatComp" : "HI"}]`
      : "";

  return `📍 ${codeText}${trackTag}`;
}

function formatStephCourseItems(items: PublicDeadline[]): string[] {
  const lines: string[] = [];
  const grouped = new Map<string, PublicDeadline[]>();
  const ungrouped: PublicDeadline[] = [];

  for (const item of items) {
    if (item.group_label && item.group_label.trim().length > 0) {
      const key = item.group_label.trim();
      const bucket = grouped.get(key) ?? [];
      bucket.push(item);
      grouped.set(key, bucket);
    } else {
      ungrouped.push(item);
    }
  }

  for (const [groupName, groupItems] of grouped.entries()) {
    lines.push(groupName);
    for (const item of groupItems) {
      const dateStr = formatStephDateValue(item);
      if (item.date_precision === "tba") {
        lines.push(`(${item.title})`);
      } else if (item.section_label) {
        lines.push(` - [${item.section_label}] ${dateStr}`);
      } else {
        lines.push(` - ${dateStr}`);
      }
    }
    lines.push("");
  }

  for (const item of ungrouped) {
    if (item.date_precision === "tba") {
      lines.push(`(${item.title})`);
    } else {
      const prefix = item.section_label ? `[${item.section_label}] ` : "";
      lines.push(`${prefix}${item.title}: ${formatStephDateValue(item)}`);
    }
  }

  while (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }

  return lines;
}

export function formatForGc(
  deadlines: PublicDeadline[],
  courses: Course[],
  options: GcFormatOptions
): string {
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const includeUpmCalendar = options.includeUpmCalendar ?? false;

  const scoped = deadlines
    .filter((d) => {
      if (!matchesTrackTab(d.track, options.trackScope, false)) return false;
      if (d.category === "holiday" && !options.includeHolidays) return false;
      if (
        (d.category === "academic" || d.category === "suspension") &&
        !includeUpmCalendar
      ) {
        return false;
      }
      return true;
    })
    .sort(compareDeadlinesChronologically);

  if (options.style === "plain") {
    return formatPlainTextGc(scoped, courseById, options);
  }

  const suspensions = scoped.filter((d) => d.category === "suspension");
  const courseItems = scoped.filter(
    (d) =>
      d.course_id !== null &&
      d.category !== "suspension" &&
      d.category !== "academic" &&
      d.category !== "holiday"
  );
  const calendarItems = scoped.filter(
    (d) =>
      (d.course_id === null && d.category !== "suspension") ||
      d.category === "academic" ||
      d.category === "holiday"
  );

  const blocks: string[] = [];
  blocks.push(options.greeting.trim() || getManilaGreeting(options.referenceDate));
  blocks.push("𝐍𝐨𝐭𝐞 𝐭𝐡𝐞 𝐝𝐚𝐭𝐞𝐬: 🗓️📍");

  for (const susp of suspensions) {
    blocks.push(`📍 ${formatStephDateValue(susp)}\n     - ${susp.title}`);
  }

  // Group course items while preserving course sort_order
  const itemsByCourseId = new Map<string, PublicDeadline[]>();
  for (const item of courseItems) {
    if (!item.course_id) continue;
    const list = itemsByCourseId.get(item.course_id) ?? [];
    list.push(item);
    itemsByCourseId.set(item.course_id, list);
  }

  const orderedCourseIds = Array.from(itemsByCourseId.keys()).sort((a, b) => {
    const ca = courseById.get(a);
    const cb = courseById.get(b);
    return (ca?.sort_order ?? 99) - (cb?.sort_order ?? 99);
  });

  for (const courseId of orderedCourseIds) {
    const course = courseById.get(courseId);
    const items = itemsByCourseId.get(courseId);
    if (!course || !items || items.length === 0) continue;

    const header = formatCourseHeader(course, options);
    const bodyLines = formatStephCourseItems(items);
    blocks.push([header, ...bodyLines].join("\n"));
  }

  if (calendarItems.length > 0) {
    blocks.push("---------------------------------------");
    for (const cal of calendarItems) {
      blocks.push(`📍 ${formatStephDateValue(cal)}\n     - ${cal.title}`);
    }
  }

  if (options.signOff.trim().length > 0) {
    blocks.push(options.signOff.trim());
  }

  const siteUrl = options.siteUrl?.trim() || "https://cs2do.vercel.app";
  const timestamp = formatManilaTimestamp(
    options.generatedAt ?? options.referenceDate ?? new Date()
  );
  blocks.push(
    `📅 Full calendar & live updates: ${siteUrl}\n🕒 Updated as of ${timestamp}`
  );

  return blocks.join("\n\n");
}

function formatPlainTextGc(
  scoped: PublicDeadline[],
  courseById: Map<string, Course>,
  options: GcFormatOptions
): string {
  const lines: string[] = [];
  lines.push(options.greeting.trim() || getManilaGreeting(options.referenceDate));
  lines.push("");
  lines.push("Upcoming CS2DO Dates:");

  for (const item of scoped) {
    const course = item.course_id ? courseById.get(item.course_id) : null;
    const prefix = course ? `[${course.code}] ` : "[UPM] ";
    const section = item.section_label ? ` (${item.section_label})` : "";
    const title = item.group_label ? `${item.group_label} - ${item.title}` : item.title;
    lines.push(`- ${prefix}${title}${section}: ${formatStephDateValue(item)}`);
  }

  if (options.signOff.trim().length > 0) {
    lines.push("");
    lines.push(options.signOff.trim());
  }

  const siteUrl = options.siteUrl?.trim() || "https://cs2do.vercel.app";
  const timestamp = formatManilaTimestamp(
    options.generatedAt ?? options.referenceDate ?? new Date()
  );
  lines.push("");
  lines.push(`Live calendar: ${siteUrl}`);
  lines.push(`Updated as of ${timestamp}`);

  return lines.join("\n");
}
