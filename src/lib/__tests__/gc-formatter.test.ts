import { describe, expect, it } from "vitest";
import {
  filterDeadlinesByTimeframe,
  formatForGc,
  toSquaredUnicode,
} from "@/lib/gc-formatter";
import type { Course, PublicDeadline } from "@/types/cs2do";

const SAMPLE_COURSES: Course[] = [
  {
    id: "c-cmsc121",
    semester_id: "sem-1",
    code: "CMSC 121",
    nickname: "Web",
    title: "Web Programming",
    track: "both",
    color_token: "maroon",
    sort_order: 1,
    is_active: true,
  },
  {
    id: "c-cmsc125",
    semester_id: "sem-1",
    code: "CMSC 125",
    nickname: "OS",
    title: "Operating Systems",
    track: "statcomp",
    color_token: "indigo",
    sort_order: 2,
    is_active: true,
  },
  {
    id: "c-cmsc127",
    semester_id: "sem-1",
    code: "CMSC 127",
    nickname: "DB",
    title: "Database Systems",
    track: "hi",
    color_token: "blue",
    sort_order: 3,
    is_active: true,
  },
];

function makeDeadline(overrides: Partial<PublicDeadline>): PublicDeadline {
  return {
    id: "d-1",
    semester_id: "sem-1",
    course_id: "c-cmsc121",
    title: "Sample Task",
    group_label: null,
    section_label: null,
    description: null,
    category: "task",
    track: "both",
    date_precision: "exact",
    start_at: "2027-02-10T23:59:00+08:00",
    end_at: null,
    is_all_day: true,
    custom_date_text: null,
    reference_url: null,
    is_anonymous: false,
    created_at: "2027-01-18T08:00:00+08:00",
    updated_at: "2027-01-18T08:00:00+08:00",
    author_display_name: "Steph",
    author_avatar_url: null,
    ...overrides,
  };
}

describe("toSquaredUnicode", () => {
  it("converts ASCII letters to squared uppercase Unicode characters", () => {
    expect(toSquaredUnicode("CMSC")).toBe("🄲🄼🅂🄲");
    expect(toSquaredUnicode("Stat 122")).toBe("🅂🅃🄰🅃 122");
    expect(toSquaredUnicode("Chem 32")).toBe("🄲🄷🄴🄼 32");
  });
});

describe("formatForGc", () => {
  it("produces Steph format with greeting, squared course codes, sub-groups, suspension, and academic divider", () => {
    const deadlines: PublicDeadline[] = [
      makeDeadline({
        id: "susp-1",
        course_id: null,
        title: "Government suspension [Walang pasok]",
        category: "suspension",
        track: "both",
        date_precision: "range",
        start_at: "2027-02-01T00:00:00+08:00",
        end_at: "2027-02-03T23:59:59+08:00",
      }),
      makeDeadline({
        id: "lab-1a",
        course_id: "c-cmsc121",
        title: "Lab 1A Exercise",
        group_label: "Final Lab Exam",
        section_label: "Lab 1A",
        start_at: "2027-02-10T00:00:00+08:00",
      }),
      makeDeadline({
        id: "lab-1b",
        course_id: "c-cmsc121",
        title: "Lab 1B Exercise",
        group_label: "Final Lab Exam",
        section_label: "Lab 1B",
        start_at: "2027-02-12T00:00:00+08:00",
      }),
      makeDeadline({
        id: "mp-tba",
        course_id: "c-cmsc125",
        title: "Machine Problem Submission",
        track: "statcomp",
        date_precision: "tba",
        start_at: null,
      }),
      makeDeadline({
        id: "hi-only",
        course_id: "c-cmsc127",
        title: "ER Diagram",
        track: "hi",
        start_at: "2027-02-15T00:00:00+08:00",
      }),
      makeDeadline({
        id: "acad-1",
        course_id: null,
        title: "End of Classes",
        category: "academic",
        track: "both",
        start_at: "2027-05-07T00:00:00+08:00",
      }),
    ];

    const statcompOut = formatForGc(deadlines, SAMPLE_COURSES, {
      style: "steph",
      trackScope: "statcomp",
      includeHolidays: false,
      includeUpmCalendar: true,
      greeting: "Good morning!",
      signOff: "Thank you",
      annotateTracksInCombined: true,
      generatedAt: new Date("2027-02-01T08:15:00+08:00"),
    });

    expect(statcompOut).toContain("Good morning!");
    expect(statcompOut).toContain("𝐍𝐨𝐭𝐞 𝐭𝐡𝐞 𝐝𝐚𝐭𝐞𝐬: 🗓️📍");
    expect(statcompOut).toContain(
      "📍 February 1 to 3, 2027\n     - Government suspension [Walang pasok]"
    );
    expect(statcompOut).toContain("📍 🄲🄼🅂🄲 121");
    expect(statcompOut).not.toContain("(Web)");
    expect(statcompOut).toContain(" - [Lab 1A] February 10, 2027");
    expect(statcompOut).toContain(" - [Lab 1B] February 12, 2027");
    expect(statcompOut).toContain("📍 🄲🄼🅂🄲 125\n(Machine Problem Submission)");
    expect(statcompOut).not.toContain("127");
    expect(statcompOut).toContain("---------------------------------------");
    expect(statcompOut).toContain("📍 May 7, 2027\n     - End of Classes");
    expect(statcompOut).toContain("Thank you\n\n📅 Full calendar & live updates: https://cs2do.vercel.app\n🕒 Updated as of Feb 1, 2027, 8:15 AM PHT");
  });

  it("annotates track-specific courses in combined mode and supports plain text", () => {
    const deadlines: PublicDeadline[] = [
      makeDeadline({
        id: "os-1",
        course_id: "c-cmsc125",
        title: "MP1",
        track: "statcomp",
        start_at: "2027-02-12T23:59:00+08:00",
        is_all_day: false,
      }),
      makeDeadline({
        id: "db-1",
        course_id: "c-cmsc127",
        title: "Schema Design",
        track: "hi",
        start_at: "2027-02-14T23:59:00+08:00",
        is_all_day: false,
      }),
    ];

    const combined = formatForGc(deadlines, SAMPLE_COURSES, {
      style: "steph",
      trackScope: "all",
      includeHolidays: false,
      greeting: "Good afternoon!",
      signOff: "Thank you",
      annotateTracksInCombined: true,
    });

    expect(combined).toContain("📍 🄲🄼🅂🄲 125 [StatComp]");
    expect(combined).toContain("📍 🄲🄼🅂🄲 127 [HI]");

    const plain = formatForGc(deadlines, SAMPLE_COURSES, {
      style: "plain",
      trackScope: "all",
      includeHolidays: false,
      greeting: "Good afternoon!",
      signOff: "Thank you",
      annotateTracksInCombined: true,
      generatedAt: new Date("2027-02-01T08:15:00+08:00"),
    });

    expect(plain).toContain("- [CMSC 125] MP1:");
    expect(plain).toContain("Live calendar: https://cs2do.vercel.app");
    expect(plain).toContain("Updated as of Feb 1, 2027, 8:15 AM PHT");
    expect(plain).not.toContain("🄲🄼🅂🄲");
  });

  it("defaults to exams and deadlines only unless UPM Calendar or Holiday are opted in", () => {
    const deadlines: PublicDeadline[] = [
      makeDeadline({
        id: "exam-1",
        course_id: "c-cmsc121",
        title: "Midterm Exam",
        category: "exam",
        start_at: "2027-03-10T09:00:00+08:00",
      }),
      makeDeadline({
        id: "task-1",
        course_id: "c-cmsc121",
        title: "MP1 Submission",
        category: "task",
        start_at: "2027-02-20T23:59:00+08:00",
      }),
      makeDeadline({
        id: "acad-1",
        course_id: null,
        title: "Start of Classes",
        category: "academic",
        start_at: "2027-01-18T00:00:00+08:00",
      }),
      makeDeadline({
        id: "hol-1",
        course_id: null,
        title: "EDSA Anniversary",
        category: "holiday",
        start_at: "2027-02-25T00:00:00+08:00",
      }),
      makeDeadline({
        id: "susp-1",
        course_id: null,
        title: "Typhoon Suspension",
        category: "suspension",
        start_at: "2027-02-12T00:00:00+08:00",
      }),
    ];

    const defaultOut = formatForGc(deadlines, SAMPLE_COURSES, {
      style: "steph",
      trackScope: "all",
      includeHolidays: false,
      greeting: "Good morning!",
      signOff: "Thank you",
      annotateTracksInCombined: true,
    });

    expect(defaultOut).toContain("Midterm Exam");
    expect(defaultOut).toContain("MP1 Submission");
    expect(defaultOut).not.toContain("Start of Classes");
    expect(defaultOut).not.toContain("EDSA Anniversary");
    expect(defaultOut).not.toContain("Typhoon Suspension");
  });
});

describe("filterDeadlinesByTimeframe", () => {
  it("leaves out deadlines whose time already passed today", () => {
    const deadlines = [
      makeDeadline({
        id: "due-5pm",
        start_at: "2027-02-08T17:00:00+08:00",
        is_all_day: false,
      }),
      makeDeadline({
        id: "due-1159",
        start_at: "2027-02-08T23:59:00+08:00",
        is_all_day: false,
      }),
    ];
    const ids = (now: string) =>
      filterDeadlinesByTimeframe(deadlines, "next_7_days", new Date(now)).map(
        (d) => d.id
      );

    expect(ids("2027-02-08T15:00:00+08:00")).toEqual(["due-5pm", "due-1159"]);
    expect(ids("2027-02-08T20:00:00+08:00")).toEqual(["due-1159"]);
  });
});
