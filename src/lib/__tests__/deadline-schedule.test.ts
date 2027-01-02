import { describe, expect, it } from "vitest";
import {
  toScheduleFields,
  toScheduleInput,
  type SavedSchedule,
} from "@/lib/deadline-schedule";
import { getManilaDateKey } from "@/lib/filters";

const saved = (over: Partial<SavedSchedule>): SavedSchedule => ({
  date_precision: "exact",
  start_at: null,
  end_at: null,
  is_all_day: false,
  custom_date_text: null,
  ...over,
});

describe("toScheduleFields", () => {
  it.each([
    ["2027-01-20T15:59:00+00:00", "2027-01-20", "23:59"],
    ["2027-01-20T15:59:00.000Z", "2027-01-20", "23:59"],
    ["2027-01-20T23:59:00+08:00", "2027-01-20", "23:59"],
    ["2027-01-19T23:00:00+00:00", "2027-01-20", "07:00"],
    ["2027-01-19T16:00:00+00:00", "2027-01-20", "00:00"],
  ])("reads %s in Philippine time", (start_at, date, time) => {
    const fields = toScheduleFields(saved({ start_at }), "task");
    expect(fields.startDate).toBe(date);
    expect(fields.startTime).toBe(time);
  });

  it("reads both ends of an exam", () => {
    const fields = toScheduleFields(
      saved({
        start_at: "2027-02-03T09:00:00+00:00",
        end_at: "2027-02-03T11:00:00+00:00",
      }),
      "exam"
    );
    expect(fields).toMatchObject({ startTime: "17:00", endTime: "19:00" });
  });
});

describe("toScheduleInput", () => {
  it.each([
    ["a deadline", "task", saved({ start_at: "2027-01-20T15:59:00+00:00" })],
    ["an exam with no end", "exam", saved({ start_at: "2027-01-20T12:00:00+00:00" })],
    ["a date to be announced", "task", saved({ date_precision: "tba" })],
    [
      "several days",
      "academic",
      saved({
        date_precision: "range",
        start_at: "2027-03-21T16:00:00+00:00",
        end_at: "2027-03-24T15:59:59+00:00",
        is_all_day: true,
      }),
    ],
    [
      "an approximate date",
      "task",
      saved({
        date_precision: "approximate",
        start_at: "2027-04-09T16:00:00+00:00",
        custom_date_text: "Around mid-April",
      }),
    ],
  ] as const)("keeps %s as it was when untouched", (_name, category, original) => {
    const fields = toScheduleFields(original, category);
    expect(toScheduleInput({ ...fields }, { saved: original, fields })).toEqual(
      original
    );
  });

  it("saves today's date for a post that had no date", () => {
    const original = saved({ date_precision: "tba" });
    const fields = toScheduleFields(original, "task");
    expect(fields.startDate).toBe("");
    const startDate = getManilaDateKey(new Date());
    expect(
      toScheduleInput({ ...fields, startDate }, { saved: original, fields })
    ).toMatchObject({
      date_precision: "exact",
      start_at: `${startDate}T23:59:00+08:00`,
    });
  });

  it("saves only the part that was changed", () => {
    const original = saved({ start_at: "2027-01-20T15:59:00+00:00" });
    const fields = toScheduleFields(original, "task");
    const next = toScheduleInput(
      { ...fields, startDate: "2027-01-22" },
      { saved: original, fields }
    );
    expect(next.start_at).toBe("2027-01-22T23:59:00+08:00");
  });

  it("builds a new exam in Philippine time", () => {
    expect(
      toScheduleInput({
        category: "exam",
        startDate: "2027-02-03",
        startTime: "17:00",
        endTime: "19:00",
      })
    ).toMatchObject({
      date_precision: "exact",
      start_at: "2027-02-03T17:00:00+08:00",
      end_at: "2027-02-03T19:00:00+08:00",
    });
  });
});
