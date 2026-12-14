import { describe, expect, it } from "vitest";
import {
  filterDeadlines,
  groupDeadlinesByUrgency,
  isUserTrusted,
  matchesTrackTab,
} from "@/lib/filters";
import type { Course, PublicDeadline, UserProfile } from "@/types/cs2do";

const COURSES: Course[] = [
  {
    id: "c-shared",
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
    id: "c-sc",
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
    id: "c-hi",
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

function makeItem(overrides: Partial<PublicDeadline>): PublicDeadline {
  return {
    id: "id-1",
    semester_id: "sem-1",
    course_id: "c-shared",
    title: "Item",
    group_label: null,
    section_label: null,
    description: null,
    category: "task",
    track: "both",
    date_precision: "exact",
    start_at: "2027-02-05T23:59:00+08:00",
    end_at: null,
    is_all_day: false,
    custom_date_text: null,
    reference_url: null,
    is_anonymous: false,
    created_at: "2027-01-18T00:00:00+08:00",
    updated_at: "2027-01-18T00:00:00+08:00",
    author_display_name: "Yani",
    author_avatar_url: null,
    ...overrides,
  };
}

describe("matchesTrackTab", () => {
  it("applies smart track filtering and sharedOnly toggle", () => {
    expect(matchesTrackTab("both", "statcomp")).toBe(true);
    expect(matchesTrackTab("statcomp", "statcomp")).toBe(true);
    expect(matchesTrackTab("hi", "statcomp")).toBe(false);

    expect(matchesTrackTab("both", "hi")).toBe(true);
    expect(matchesTrackTab("hi", "hi")).toBe(true);
    expect(matchesTrackTab("statcomp", "hi")).toBe(false);

    expect(matchesTrackTab("statcomp", "all", true)).toBe(false);
    expect(matchesTrackTab("both", "all", true)).toBe(true);
  });
});

describe("isUserTrusted", () => {
  const baseUser: UserProfile = {
    id: "u1",
    email: "student@up.edu.ph",
    display_name: "Student",
    avatar_url: null,
    track: "statcomp",
    role: "student",
    prestige_score: 20,
    manual_trusted: false,
    created_at: "2026-12-15T00:00:00+08:00",
  };

  it("unlocks auto-approve at 30 prestige, manual override, or moderator role", () => {
    expect(isUserTrusted(null)).toBe(false);
    expect(isUserTrusted(baseUser)).toBe(false);
    expect(isUserTrusted({ ...baseUser, prestige_score: 30 })).toBe(true);
    expect(isUserTrusted({ ...baseUser, manual_trusted: true })).toBe(true);
    expect(isUserTrusted({ ...baseUser, role: "block_rep" })).toBe(true);
    expect(isUserTrusted({ ...baseUser, role: "admin" })).toBe(true);
  });
});

describe("filterDeadlines & groupDeadlinesByUrgency", () => {
  it("filters by track tab and search query and groups into urgency buckets", () => {
    const items = [
      makeItem({
        id: "1",
        course_id: "c-shared",
        title: "Web Lab 1",
        track: "both",
        start_at: "2027-02-01T23:59:00+08:00",
      }),
      makeItem({
        id: "2",
        course_id: "c-sc",
        title: "OS Scheduling MP",
        track: "statcomp",
        start_at: "2027-02-05T23:59:00+08:00",
      }),
      makeItem({
        id: "3",
        course_id: "c-hi",
        title: "DB Schema",
        track: "hi",
        date_precision: "tba",
        start_at: null,
      }),
    ];

    const scVisible = filterDeadlines(items, COURSES, {
      trackTab: "statcomp",
      sharedOnly: false,
      courseId: "all",
      category: "all",
      searchQuery: "",
    });
    expect(scVisible.map((i) => i.id)).toEqual(["1", "2"]);

    const grouped = groupDeadlinesByUrgency(
      items,
      new Date("2027-02-01T09:00:00+08:00")
    );
    expect(grouped.map((g) => g.bucket)).toEqual([
      "Urgent / Today",
      "This Week",
      "Date TBA",
    ]);
  });
});
