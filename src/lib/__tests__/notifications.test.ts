import { describe, expect, it } from "vitest";
import {
  buildNotificationFeed,
  countUnreadNotifications,
  extractScheduleChange,
  getNotificationScopeLabel,
} from "@/lib/notifications";
import type { Course, PublicDeadline, UserCourseEnrollment } from "@/types/cs2do";

const COURSES: Course[] = [
  {
    id: "c-cmsc124",
    semester_id: "sem-1",
    code: "CMSC 124",
    nickname: "PL",
    title: "Design & Implementation of Programming Languages",
    track: "hi",
    color_token: "violet",
    sort_order: 1,
    is_active: true,
  },
  {
    id: "c-math120",
    semester_id: "sem-1",
    code: "Math 120",
    nickname: "LinAlg",
    title: "Linear Algebra",
    track: "statcomp",
    color_token: "emerald",
    sort_order: 2,
    is_active: true,
  },
  {
    id: "c-cmsc121",
    semester_id: "sem-1",
    code: "CMSC 121",
    nickname: "Web",
    title: "Web Programming",
    track: "both",
    color_token: "maroon",
    sort_order: 3,
    is_active: true,
  },
];

function makeDeadline(overrides: Partial<PublicDeadline>): PublicDeadline {
  return {
    id: "dl-1",
    semester_id: "sem-1",
    course_id: "c-cmsc124",
    title: "Activity #1",
    group_label: null,
    section_label: "LAB",
    description: null,
    category: "task",
    track: "hi",
    date_precision: "exact",
    start_at: "2027-02-05T15:59:00Z",
    end_at: null,
    is_all_day: false,
    custom_date_text: null,
    reference_url: null,
    is_anonymous: false,
    created_at: "2026-12-22T10:00:00Z",
    updated_at: "2026-12-22T10:00:00Z",
    update_history: [],
    author_display_name: "Zeyan Amilee Irabagon",
    author_avatar_url: null,
    ...overrides,
  };
}

describe("extractScheduleChange", () => {
  it("extracts migration-017 explicit schedule diffs", () => {
    expect(
      extractScheduleChange("Updated schedule from 4:59 PM to 11:59 PM")
    ).toEqual({ from: "4:59 PM", to: "11:59 PM" });

    expect(
      extractScheduleChange(
        "Updated schedule from Feb 5, 5:00 PM to Feb 6, 11:59 PM"
      )
    ).toEqual({ from: "Feb 5, 5:00 PM", to: "Feb 6, 11:59 PM" });
  });

  it("extracts only the schedule line from multi-line edits", () => {
    const summary = [
      'Updated title from "Activity 1" to "Activity #1"',
      "Updated schedule from 4:59 PM to 11:59 PM",
      "Updated notes",
    ].join("\n");

    expect(extractScheduleChange(summary)).toEqual({
      from: "4:59 PM",
      to: "11:59 PM",
    });
  });

  it("returns null for non-schedule edits in both new and legacy formats", () => {
    expect(
      extractScheduleChange('Updated title from "Quiz 1" to "Quiz #1"')
    ).toBeNull();
    expect(extractScheduleChange("Updated notes")).toBeNull();
    expect(extractScheduleChange("Added reference link")).toBeNull();
    expect(extractScheduleChange("Updated section from LAB 1 to LAB 2")).toBeNull();
    expect(
      extractScheduleChange("Updated category from Deadline to Exam")
    ).toBeNull();
    expect(
      extractScheduleChange(
        "Updated track from Health Informatics to Both Tracks"
      )
    ).toBeNull();
    expect(extractScheduleChange("Updated title, notes")).toBeNull();
    expect(extractScheduleChange("Updated link")).toBeNull();
    expect(extractScheduleChange(null)).toBeNull();
  });

  it("supports pre-migration-017 legacy schedule summaries", () => {
    expect(extractScheduleChange("Updated schedule")).toEqual({
      from: null,
      to: null,
    });
    expect(extractScheduleChange("Updated title, schedule")).toEqual({
      from: null,
      to: null,
    });
  });
});

describe("buildNotificationFeed", () => {
  const now = new Date("2026-12-24T10:00:00Z");

  it("scopes notifications to enrolled subjects (with section match) and excludes UPM Calendar & Holidays", () => {
    const deadlines: PublicDeadline[] = [
      makeDeadline({ id: "enrolled-lec", section_label: "LEC" }),
      makeDeadline({ id: "enrolled-lab-match", section_label: "LAB 1" }),
      makeDeadline({ id: "enrolled-lab-other", section_label: "LAB 2" }),
      makeDeadline({
        id: "other-course",
        course_id: "c-math120",
        track: "statcomp",
        title: "Problem Set 1",
      }),
      makeDeadline({
        id: "upm-cal",
        course_id: null,
        category: "academic",
        track: "both",
        title: "Start of Classes",
        section_label: null,
      }),
      makeDeadline({
        id: "holiday-item",
        course_id: null,
        category: "holiday",
        track: "both",
        title: "Labor Day",
        section_label: null,
      }),
    ];

    const userCourses: UserCourseEnrollment[] = [
      { course_id: "c-cmsc124", section_label: "LAB 1" },
    ];

    const items = buildNotificationFeed({
      deadlines,
      courses: COURSES,
      currentUser: { track: "hi" },
      userCourses,
      now,
    });

    expect(items.map((i) => i.deadline.id).sort()).toEqual([
      "enrolled-lab-match",
      "enrolled-lec",
    ]);
  });

  it("falls back to user track when logged in with no enrolled subjects", () => {
    const deadlines: PublicDeadline[] = [
      makeDeadline({ id: "hi-dl", course_id: "c-cmsc124", track: "hi" }),
      makeDeadline({ id: "sc-dl", course_id: "c-math120", track: "statcomp" }),
      makeDeadline({ id: "both-dl", course_id: "c-cmsc121", track: "both" }),
    ];

    const items = buildNotificationFeed({
      deadlines,
      courses: COURSES,
      currentUser: { track: "statcomp" },
      userCourses: [],
      now,
    });

    expect(items.map((i) => i.deadline.id).sort()).toEqual(["both-dl", "sc-dl"]);
  });

  it("includes all tracks for logged-out users while excluding UPM Calendar & Holidays", () => {
    const deadlines: PublicDeadline[] = [
      makeDeadline({ id: "hi-dl", course_id: "c-cmsc124", track: "hi" }),
      makeDeadline({ id: "sc-dl", course_id: "c-math120", track: "statcomp" }),
      makeDeadline({
        id: "upm-cal",
        course_id: null,
        category: "academic",
        track: "both",
        title: "Deadline for Dropping Subjects",
        section_label: null,
      }),
      makeDeadline({
        id: "holiday-item",
        course_id: null,
        category: "holiday",
        track: "both",
        title: "Labor Day",
        section_label: null,
      }),
    ];

    const items = buildNotificationFeed({
      deadlines,
      courses: COURSES,
      currentUser: null,
      userCourses: [],
      now,
    });

    expect(items.map((i) => i.deadline.id).sort()).toEqual(["hi-dl", "sc-dl"]);
  });

  it("emits schedule changes for older deadlines within the 30-day window and skips title-only edits", () => {
    const deadlines: PublicDeadline[] = [
      makeDeadline({
        id: "old-dl",
        title: "Exam #1",
        category: "exam",
        section_label: "LEC",
        created_at: "2026-11-10T08:00:00Z", // 44 days ago -> excluded as "added"
        author_display_name: "Anonymous",
        update_history: [
          {
            updated_at: "2026-12-23T08:00:00Z", // 1 day ago -> included
            updated_by_name: "Ejana Mary Inocencio",
            summary:
              'Updated title from "Exam 1" to "Exam #1"\nUpdated schedule from 5:00 PM to 7:00 PM',
          },
          {
            updated_at: "2026-12-23T09:00:00Z", // title-only -> excluded
            updated_by_name: "Ejana Mary Inocencio",
            summary: 'Updated title from "Exam 1" to "Exam #1"',
          },
        ],
      }),
    ];

    const items = buildNotificationFeed({
      deadlines,
      courses: COURSES,
      currentUser: null,
      userCourses: [],
      now,
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      kind: "schedule_updated",
      actorName: "Ejana Mary Inocencio",
      targetLabel: "CMSC 124 LEC - Exam #1",
      scheduleNoun: "schedule",
      scheduleChange: { from: "5:00 PM", to: "7:00 PM" },
    });
  });

  it("preserves anonymous author names, sorts newest first, and caps at 30 items", () => {
    const deadlines: PublicDeadline[] = Array.from({ length: 35 }, (_, i) => {
      const ts = new Date(now.getTime() - i * 3_600_000).toISOString();
      return makeDeadline({
        id: `dl-${i}`,
        created_at: ts,
        author_display_name: i === 0 ? "Anonymous" : `User ${i}`,
      });
    });

    const items = buildNotificationFeed({
      deadlines,
      courses: COURSES,
      currentUser: null,
      userCourses: [],
      now,
    });

    expect(items).toHaveLength(30);
    expect(items[0]?.deadline.id).toBe("dl-0");
    expect(items[0]?.actorName).toBe("Anonymous");
    expect(items[29]?.deadline.id).toBe("dl-29");
  });
});

describe("countUnreadNotifications", () => {
  const sample = [
    { timestampMs: Date.parse("2026-12-24T09:00:00Z") },
    { timestampMs: Date.parse("2026-12-23T09:00:00Z") },
    { timestampMs: Date.parse("2026-12-22T09:00:00Z") },
  ];

  it("always returns 0 when logged out", () => {
    expect(countUnreadNotifications(sample, null, false)).toBe(0);
    expect(countUnreadNotifications(sample, "2026-12-01T00:00:00Z", false)).toBe(
      0
    );
  });

  it("counts all items when seenAt is null for logged-in users", () => {
    expect(countUnreadNotifications(sample, null, true)).toBe(3);
  });

  it("counts only items strictly newer than seenAt", () => {
    expect(countUnreadNotifications(sample, "2026-12-23T09:00:00Z", true)).toBe(
      1
    );
    expect(countUnreadNotifications(sample, "2026-12-24T09:00:00Z", true)).toBe(
      0
    );
  });
});

describe("getNotificationScopeLabel", () => {
  it("omits UPM Calendar from all notification scope labels", () => {
    expect(getNotificationScopeLabel(null, [])).toBe("All Tracks");
    expect(
      getNotificationScopeLabel({ track: "hi" }, [
        { course_id: "c-cmsc124", section_label: "LAB 1" },
      ])
    ).toBe("My Subjects");
    expect(getNotificationScopeLabel({ track: "statcomp" }, [])).toBe(
      "Statistical Computing"
    );
    expect(getNotificationScopeLabel({ track: "hi" }, [])).toBe(
      "Health Informatics"
    );
    expect(getNotificationScopeLabel({ track: "both" }, [])).toBe("All Tracks");
  });
});
