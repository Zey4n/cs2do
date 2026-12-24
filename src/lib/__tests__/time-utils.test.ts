import { describe, expect, it } from "vitest";
import {
  addMinutesToTime24,
  formatTime24,
  getDurationMinutes,
  parseTime24,
  shiftManilaDateKey,
  time24ToMinutes,
} from "@/lib/time-utils";

describe("parseTime24 and formatTime24", () => {
  const cases: Array<{
    time24: string;
    parsed: { hour12: number; minute: number; period: "AM" | "PM" };
  }> = [
    { time24: "00:00", parsed: { hour12: 12, minute: 0, period: "AM" } },
    { time24: "00:30", parsed: { hour12: 12, minute: 30, period: "AM" } },
    { time24: "08:00", parsed: { hour12: 8, minute: 0, period: "AM" } },
    { time24: "11:59", parsed: { hour12: 11, minute: 59, period: "AM" } },
    { time24: "12:00", parsed: { hour12: 12, minute: 0, period: "PM" } },
    { time24: "12:30", parsed: { hour12: 12, minute: 30, period: "PM" } },
    { time24: "17:00", parsed: { hour12: 5, minute: 0, period: "PM" } },
    { time24: "23:59", parsed: { hour12: 11, minute: 59, period: "PM" } },
  ];

  it("round-trips between 24h strings and 12h parts", () => {
    for (const c of cases) {
      expect(parseTime24(c.time24)).toEqual(c.parsed);
      expect(
        formatTime24(c.parsed.hour12, c.parsed.minute, c.parsed.period)
      ).toBe(c.time24);
    }
  });

  it("falls back safely on invalid values", () => {
    expect(parseTime24("", "17:00")).toEqual({
      hour12: 5,
      minute: 0,
      period: "PM",
    });
    expect(parseTime24("25:99")).toEqual({
      hour12: 11,
      minute: 59,
      period: "PM",
    });
  });
});

describe("time math helpers", () => {
  it("converts time strings to minutes since midnight", () => {
    expect(time24ToMinutes("00:00")).toBe(0);
    expect(time24ToMinutes("09:30")).toBe(570);
    expect(time24ToMinutes("23:59")).toBe(1439);
  });

  it("adds minutes and clamps to 23:59 on the same day", () => {
    expect(addMinutesToTime24("17:00", 120)).toBe("19:00");
    expect(addMinutesToTime24("09:00", 90)).toBe("10:30");
    expect(addMinutesToTime24("22:30", 120)).toBe("23:59");
    expect(addMinutesToTime24("00:30", -60)).toBe("00:00");
  });

  it("computes positive and negative durations", () => {
    expect(getDurationMinutes("17:00", "19:00")).toBe(120);
    expect(getDurationMinutes("09:00", "10:30")).toBe(90);
    expect(getDurationMinutes("19:00", "17:00")).toBe(-120);
  });
});

describe("shiftManilaDateKey", () => {
  it("shifts dates across month and year boundaries", () => {
    expect(shiftManilaDateKey("2026-12-24", 1)).toBe("2026-12-25");
    expect(shiftManilaDateKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftManilaDateKey("2027-01-31", 1)).toBe("2027-02-01");
    expect(shiftManilaDateKey("2027-03-01", -1)).toBe("2027-02-28");
  });
});
