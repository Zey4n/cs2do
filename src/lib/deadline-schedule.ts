import { getManilaDateKey, getManilaTime24 } from "@/lib/filters";
import type {
  CreateDeadlineInput,
  DeadlineCategory,
  PublicDeadline,
} from "@/types/cs2do";

/** The date and time fields of the deadline form, in Philippine time. */
export interface ScheduleFields {
  category: DeadlineCategory;
  startDate: string;
  startTime: string;
  endTime: string;
}

export type SavedSchedule = Pick<
  PublicDeadline,
  "date_precision" | "start_at" | "end_at" | "is_all_day" | "custom_date_text"
>;

export type ScheduleInput = Required<
  Pick<CreateDeadlineInput, keyof SavedSchedule>
>;

/** Fills the form fields from a saved deadline. No date yet stays blank. */
export function toScheduleFields(
  saved: SavedSchedule,
  category: DeadlineCategory
): ScheduleFields {
  const hasTime = Boolean(saved.start_at) && !saved.is_all_day;
  return {
    category,
    startDate: saved.start_at ? getManilaDateKey(saved.start_at) : "",
    startTime:
      hasTime && saved.start_at
        ? getManilaTime24(saved.start_at)
        : category === "exam"
        ? "17:00"
        : "23:59",
    endTime: saved.end_at ? getManilaTime24(saved.end_at) : "19:00",
  };
}

export function isSameSchedule(a: ScheduleFields, b: ScheduleFields): boolean {
  return (
    a.category === b.category &&
    a.startDate === b.startDate &&
    a.startTime === b.startTime &&
    (a.category !== "exam" || a.endTime === b.endTime)
  );
}

/**
 * Turns the form fields into what gets saved. An untouched schedule is returned
 * as it was, because the form can't show everything a saved one may hold
 * (several days, no date yet, a custom date text).
 */
export function toScheduleInput(
  fields: ScheduleFields,
  original?: { saved: SavedSchedule; fields: ScheduleFields } | null
): ScheduleInput {
  if (original && isSameSchedule(fields, original.fields)) {
    const { date_precision, start_at, end_at, is_all_day, custom_date_text } =
      original.saved;
    return { date_precision, start_at, end_at, is_all_day, custom_date_text };
  }
  const isCalendarEvent =
    fields.category === "academic" || fields.category === "holiday";
  return {
    date_precision: "exact",
    start_at: isCalendarEvent
      ? `${fields.startDate}T00:00:00+08:00`
      : `${fields.startDate}T${fields.startTime || "23:59"}:00+08:00`,
    end_at:
      fields.category === "exam"
        ? `${fields.startDate}T${fields.endTime || "19:00"}:00+08:00`
        : null,
    is_all_day: isCalendarEvent,
    custom_date_text: null,
  };
}
