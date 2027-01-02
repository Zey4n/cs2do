import { describe, expect, it } from "vitest";
import {
  DEFAULT_BOARD_SCALE,
  buildDeadlineUpdateSummary,
  filterCoursesForTab,
  filterDeadlines,
  formatListRowDate,
  formatListRowTime,
  formatMobileRowDate,
  formatRelativeCountdown,
  formatRequirementTitle,
  formatShortCourseCode,
  getGreetingFirstName,
  getRoleLabel,
  getSafeExternalUrl,
  groupDeadlinesByUrgency,
  hasDeadlinePassed,
  isAdmin,
  isUserTrusted,
  matchesTrackTab,
  matchesUserSection,
  normalizeBoardLayout,
  normalizeBoardScale,
  parseUpdateHistoryLine,
} from "@/lib/filters";
import type {
  Course,
  PublicDeadline,
  UserCourseEnrollment,
  UserProfile,
} from "@/types/cs2do";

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
    first_name: "Student",
    avatar_url: null,
    track: "statcomp",
    role: "student",
    prestige_score: 20,
    manual_trusted: false,
    onboarding_semester_id: null,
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
      "Today",
      "This Week",
      "Date TBA",
    ]);
  });

  it("buckets This Week and Next Week by Monday–Sunday calendar weeks", () => {
    // Saturday reference (Dec 19, 2026) -> Sat is Today, Sun Dec 20 is Tomorrow, Mon Dec 21 & Sun Dec 27 are Next Week; Mon Dec 28 is Upcoming
    const satItems = [
      makeItem({ id: "sat", start_at: "2026-12-19T23:59:00+08:00" }),
      makeItem({ id: "sun-this", start_at: "2026-12-20T23:59:00+08:00" }),
      makeItem({ id: "mon-next", start_at: "2026-12-21T23:59:00+08:00" }),
      makeItem({ id: "sun-next", start_at: "2026-12-27T23:59:00+08:00" }),
      makeItem({ id: "mon-later", start_at: "2026-12-28T23:59:00+08:00" }),
    ];
    const satGrouped = groupDeadlinesByUrgency(
      satItems,
      new Date("2026-12-19T09:00:00+08:00")
    );
    expect(
      satGrouped.map((g) => [g.bucket, g.items.map((i) => i.id)])
    ).toEqual([
      ["Today", ["sat"]],
      ["Tomorrow", ["sun-this"]],
      ["Next Week", ["mon-next", "sun-next"]],
      ["Upcoming", ["mon-later"]],
    ]);

    // Monday reference (Dec 21, 2026) -> Mon is Today, Tue is Tomorrow, Wed Dec 23..Sun Dec 27 are This Week; Mon Dec 28..Sun Jan 3 are Next Week
    const monItems = [
      makeItem({ id: "mon-today", start_at: "2026-12-21T23:59:00+08:00" }),
      makeItem({ id: "tue-tmrw", start_at: "2026-12-22T23:59:00+08:00" }),
      makeItem({ id: "wed-this", start_at: "2026-12-23T23:59:00+08:00" }),
      makeItem({ id: "sun-this", start_at: "2026-12-27T23:59:00+08:00" }),
      makeItem({ id: "mon-next", start_at: "2026-12-28T23:59:00+08:00" }),
      makeItem({ id: "sun-next", start_at: "2027-01-03T23:59:00+08:00" }),
      makeItem({ id: "mon-later", start_at: "2027-01-04T23:59:00+08:00" }),
    ];
    const monGrouped = groupDeadlinesByUrgency(
      monItems,
      new Date("2026-12-21T09:00:00+08:00")
    );
    expect(
      monGrouped.map((g) => [g.bucket, g.items.map((i) => i.id)])
    ).toEqual([
      ["Today", ["mon-today"]],
      ["Tomorrow", ["tue-tmrw"]],
      ["This Week", ["wed-this", "sun-this"]],
      ["Next Week", ["mon-next", "sun-next"]],
      ["Upcoming", ["mon-later"]],
    ]);

    // Friday reference (Dec 18, 2026) -> Sun Dec 20 is This Week; Fri Dec 25 (7 days) & Sat Dec 26 (8 days) are Next Week; Mon Dec 28 is Upcoming
    const friItems = [
      makeItem({ id: "sun-this", start_at: "2026-12-20T23:59:00+08:00" }),
      makeItem({ id: "fri-7d", start_at: "2026-12-25T23:59:00+08:00" }),
      makeItem({ id: "sat-8d", start_at: "2026-12-26T23:59:00+08:00" }),
      makeItem({ id: "mon-later", start_at: "2026-12-28T23:59:00+08:00" }),
    ];
    const friGrouped = groupDeadlinesByUrgency(
      friItems,
      new Date("2026-12-18T01:30:00+08:00")
    );
    expect(
      friGrouped.map((g) => [g.bucket, g.items.map((i) => i.id)])
    ).toEqual([
      ["This Week", ["sun-this"]],
      ["Next Week", ["fri-7d", "sat-8d"]],
      ["Upcoming", ["mon-later"]],
    ]);
  });

  it("moves per-user completed future tasks and exams into Past without affecting others", () => {
    const items = [
      makeItem({ id: "dl-future", start_at: "2027-02-19T23:59:00+08:00" }),
      makeItem({
        id: "exam-tmrw",
        category: "exam",
        start_at: "2027-02-02T17:00:00+08:00",
        end_at: "2027-02-02T19:00:00+08:00",
      }),
      makeItem({ id: "dl-tba", date_precision: "tba", start_at: null }),
    ];

    const completed = new Set(["dl-future", "exam-tmrw", "dl-tba"]);
    const grouped = groupDeadlinesByUrgency(
      items,
      new Date("2027-02-01T09:00:00+08:00"),
      completed
    );
    expect(grouped.map((g) => [g.bucket, g.items.map((i) => i.id)])).toEqual([
      ["Past", ["exam-tmrw", "dl-future", "dl-tba"]],
    ]);

    const uncompleted = groupDeadlinesByUrgency(
      items,
      new Date("2027-02-01T09:00:00+08:00")
    );
    expect(
      uncompleted.map((g) => [g.bucket, g.items.map((i) => i.id)])
    ).toEqual([
      ["Tomorrow", ["exam-tmrw"]],
      ["Upcoming", ["dl-future"]],
      ["Date TBA", ["dl-tba"]],
    ]);
  });
});

describe("hasDeadlinePassed", () => {
  const at = (iso: string) => new Date(iso);

  it("archives a timed deadline once its minute is over", () => {
    const fivePm = makeItem({ start_at: "2027-02-08T17:00:00+08:00" });
    expect(hasDeadlinePassed(fivePm, at("2027-02-08T16:59:59+08:00"))).toBe(false);
    expect(hasDeadlinePassed(fivePm, at("2027-02-08T17:00:59+08:00"))).toBe(false);
    expect(hasDeadlinePassed(fivePm, at("2027-02-08T17:01:00+08:00"))).toBe(true);
  });

  it("keeps an 11:59 PM deadline up until midnight", () => {
    const lateNight = makeItem({ start_at: "2027-02-08T23:59:00+08:00" });
    expect(hasDeadlinePassed(lateNight, at("2027-02-08T23:59:59+08:00"))).toBe(false);
    expect(hasDeadlinePassed(lateNight, at("2027-02-09T00:00:00+08:00"))).toBe(true);
  });

  it("keeps an exam up while it is ongoing and archives it after end_at", () => {
    const exam = makeItem({
      category: "exam",
      start_at: "2027-02-08T17:00:00+08:00",
      end_at: "2027-02-08T19:00:00+08:00",
    });
    expect(hasDeadlinePassed(exam, at("2027-02-08T18:30:00+08:00"))).toBe(false);
    expect(hasDeadlinePassed(exam, at("2027-02-08T19:01:00+08:00"))).toBe(true);
  });

  it("keeps date-only items up until their last day ends", () => {
    const midnight = "2027-02-08T00:00:00+08:00";
    const dateOnly = [
      makeItem({ is_all_day: true, start_at: midnight }),
      makeItem({ date_precision: "approximate", start_at: midnight }),
      makeItem({ custom_date_text: "Feb 8, after class", start_at: midnight }),
      makeItem({
        date_precision: "range",
        start_at: "2027-02-05T00:00:00+08:00",
        end_at: midnight,
      }),
    ];
    for (const item of dateOnly) {
      expect(hasDeadlinePassed(item, at("2027-02-08T23:59:59+08:00"))).toBe(false);
      expect(hasDeadlinePassed(item, at("2027-02-09T00:00:00+08:00"))).toBe(true);
    }
  });

  it("never archives Date TBA", () => {
    const tba = makeItem({ date_precision: "tba", start_at: null });
    expect(hasDeadlinePassed(tba, at("2030-01-01T00:00:00+08:00"))).toBe(false);
  });

  it("moves passed items from Today to Past unless the user reopened them", () => {
    const items = [
      makeItem({ id: "due-5pm", start_at: "2027-02-08T17:00:00+08:00" }),
      makeItem({ id: "due-1159", start_at: "2027-02-08T23:59:00+08:00" }),
    ];
    const buckets = (reopened?: Set<string>) =>
      groupDeadlinesByUrgency(
        items,
        at("2027-02-08T20:00:00+08:00"),
        undefined,
        reopened
      ).map((g) => [g.bucket, g.items.map((i) => i.id)]);

    expect(buckets()).toEqual([
      ["Today", ["due-1159"]],
      ["Past", ["due-5pm"]],
    ]);
    expect(buckets(new Set(["due-5pm"]))).toEqual([
      ["Today", ["due-5pm", "due-1159"]],
    ]);
  });
});

describe("onboarding greeting & My Subjects section filtering", () => {
  it("resolves full first name greeting with fallback", () => {
    expect(
      getGreetingFirstName({
        first_name: "Zeyan Amilee",
        display_name: "Zeyan Amilee Irabagon",
      })
    ).toBe("Zeyan Amilee");
    expect(
      getGreetingFirstName({
        first_name: null,
        display_name: "Zeyan Amilee Irabagon",
      })
    ).toBe("Zeyan Amilee");
    expect(
      getGreetingFirstName({
        first_name: null,
        display_name: "Philip Rafael S. Ignacio",
      })
    ).toBe("Philip Rafael");
    expect(
      getGreetingFirstName({
        first_name: null,
        display_name: "Yani Santos",
      })
    ).toBe("Yani");
    expect(
      getGreetingFirstName({
        first_name: null,
        display_name: "Zeyan",
      })
    ).toBe("Zeyan");
  });

  it("matches lab sections while keeping lecture and untagged deadlines visible", () => {
    expect(matchesUserSection("Lab 1A", "Lab 1A")).toBe(true);
    expect(matchesUserSection("1A", "Lab 1A")).toBe(true);
    expect(matchesUserSection("Lab 1B", "Lab 1A")).toBe(false);
    expect(matchesUserSection("Lec", "Lab 1A")).toBe(true);
    expect(matchesUserSection(null, "Lab 1A")).toBe(true);
    expect(matchesUserSection("Lab 1B", null)).toBe(true);
  });

  it("filters My Subjects by confirmed enrollments, lab sections, and UPM calendar items", () => {
    const items = [
      makeItem({
        id: "web-1a",
        course_id: "c-shared",
        section_label: "Lab 1A",
        title: "Web Lab 1A",
      }),
      makeItem({
        id: "web-1b",
        course_id: "c-shared",
        section_label: "Lab 1B",
        title: "Web Lab 1B",
      }),
      makeItem({
        id: "web-lec",
        course_id: "c-shared",
        section_label: "Lec",
        title: "Web Lecture Exam",
      }),
      makeItem({
        id: "os-1",
        course_id: "c-sc",
        track: "statcomp",
        title: "OS MP1",
      }),
      makeItem({
        id: "upm-1",
        course_id: null,
        category: "academic",
        title: "Mid-Semester",
        start_at: "2027-03-16T00:00:00+08:00",
      }),
    ];

    const enrollments: UserCourseEnrollment[] = [
      { course_id: "c-shared", section_label: "Lab 1A" },
    ];

    const visible = filterDeadlines(
      items,
      COURSES,
      {
        trackTab: "my",
        sharedOnly: false,
        courseId: "all",
        category: "all",
        searchQuery: "",
      },
      enrollments
    );

    expect(visible.map((v) => v.id)).toEqual(["web-1a", "web-lec", "upm-1"]);
  });

  it("filters Exams + Deadlines only while excluding UPM Calendar and Holiday", () => {
    const items = [
      makeItem({ id: "ex-1", category: "exam", title: "Midterm" }),
      makeItem({ id: "dl-1", category: "task", title: "MP1" }),
      makeItem({ id: "ac-1", category: "academic", title: "Mid-Sem", course_id: null }),
      makeItem({ id: "hol-1", category: "holiday", title: "Holiday", course_id: null }),
    ];

    const filtered = filterDeadlines(items, COURSES, {
      trackTab: "all",
      sharedOnly: false,
      courseId: "all",
      category: "exams_deadlines",
      searchQuery: "",
    });

    expect(filtered.map((i) => i.id)).toEqual(["ex-1", "dl-1"]);

    const withCalendarAndHolidays = filterDeadlines(items, COURSES, {
      trackTab: "all",
      sharedOnly: false,
      courseId: "all",
      category: "exams_deadlines",
      searchQuery: "",
      includeUpmCalendar: true,
      includeHolidays: true,
    });
    expect(withCalendarAndHolidays.map((i) => i.id).sort()).toEqual([
      "ac-1",
      "dl-1",
      "ex-1",
      "hol-1",
    ]);
  });

  it("formats relative countdowns for imminent and multi-day deadlines", () => {
    const now = new Date("2027-01-29T18:59:00+08:00");
    expect(
      formatRelativeCountdown(
        {
          date_precision: "exact",
          start_at: "2027-01-29T19:41:00+08:00",
          end_at: null,
          is_all_day: false,
        },
        now
      )
    ).toEqual({ label: "(in 42 mins)", isImminent: true });

    expect(
      formatRelativeCountdown(
        {
          date_precision: "exact",
          start_at: "2027-01-29T18:59:30+08:00",
          end_at: null,
          is_all_day: false,
        },
        now
      )
    ).toEqual({ label: "(in 1 min)", isImminent: true });

    expect(
      formatRelativeCountdown(
        {
          date_precision: "exact",
          start_at: "2027-01-29T19:59:00+08:00",
          end_at: null,
          is_all_day: false,
        },
        now
      )
    ).toEqual({ label: "(in 1 hr)", isImminent: true });

    expect(
      formatRelativeCountdown(
        {
          date_precision: "exact",
          start_at: "2027-01-29T23:59:00+08:00",
          end_at: null,
          is_all_day: false,
        },
        now
      )
    ).toEqual({ label: "(in 5 hrs)", isImminent: true });

    expect(
      formatRelativeCountdown(
        {
          date_precision: "exact",
          start_at: "2027-02-01T23:59:00+08:00",
          end_at: null,
          is_all_day: false,
        },
        now
      )
    ).toEqual({ label: "(in 3 days)", isImminent: false });

    expect(
      formatRelativeCountdown(
        {
          date_precision: "tba",
          start_at: null,
          end_at: null,
          is_all_day: true,
        },
        now
      )
    ).toBeNull();
  });
});

describe("isAdmin & getSafeExternalUrl", () => {
  const baseUser: UserProfile = {
    id: "u1",
    email: "student@up.edu.ph",
    display_name: "Student",
    first_name: "Student",
    avatar_url: null,
    track: "hi",
    role: "student",
    prestige_score: 0,
    manual_trusted: false,
    onboarding_semester_id: null,
    created_at: "2026-12-15T00:00:00+08:00",
  };

  it("grants admin access strictly to admin role", () => {
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin(baseUser)).toBe(false);
    expect(isAdmin({ ...baseUser, role: "block_rep" })).toBe(false);
    expect(isAdmin({ ...baseUser, role: "admin" })).toBe(true);
  });

  it("maps internal roles to User, Moderator, and Admin display labels", () => {
    expect(getRoleLabel("student")).toBe("User");
    expect(getRoleLabel("block_rep")).toBe("Moderator");
    expect(getRoleLabel("admin")).toBe("Admin");
  });

  it("allows only http and https external URLs", () => {
    expect(getSafeExternalUrl("https://uvle.up.edu.ph/course/view.php?id=1")).toBe(
      "https://uvle.up.edu.ph/course/view.php?id=1"
    );
    expect(getSafeExternalUrl("http://example.com/syllabus")).toBe(
      "http://example.com/syllabus"
    );
    expect(getSafeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(getSafeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(getSafeExternalUrl("not a url")).toBeNull();
    expect(getSafeExternalUrl("   ")).toBeNull();
    expect(getSafeExternalUrl(null)).toBeNull();
  });
});

describe("list row date, time, and requirement formatting", () => {
  it("formats exact date as Month Day, Weekday, ranges cleanly, and TBA", () => {
    expect(
      formatListRowDate({
        date_precision: "exact",
        start_at: "2027-02-05T17:00:00+08:00",
        end_at: "2027-02-05T19:00:00+08:00",
        custom_date_text: null,
      })
    ).toBe("February 5, Friday");

    expect(
      formatListRowDate({
        date_precision: "range",
        start_at: "2027-03-22T00:00:00+08:00",
        end_at: "2027-03-24T23:59:59+08:00",
        custom_date_text: null,
      })
    ).toBe("March 22–24");

    expect(
      formatListRowDate({
        date_precision: "tba",
        start_at: null,
        end_at: null,
        custom_date_text: null,
      })
    ).toBe("Date TBA");
  });

  it("formats compact time ranges and returns null for all-day items", () => {
    expect(
      formatListRowTime({
        date_precision: "exact",
        start_at: "2027-02-05T17:00:00+08:00",
        end_at: "2027-02-05T19:00:00+08:00",
        is_all_day: false,
        custom_date_text: null,
      })
    ).toBe("5PM–7PM");

    expect(
      formatListRowTime({
        date_precision: "exact",
        start_at: "2027-02-05T23:59:00+08:00",
        end_at: null,
        is_all_day: false,
        custom_date_text: null,
      })
    ).toBe("11:59PM");

    expect(
      formatListRowTime({
        date_precision: "exact",
        start_at: "2027-02-05T00:00:00+08:00",
        end_at: null,
        is_all_day: true,
        custom_date_text: null,
      })
    ).toBeNull();
  });

  it("shortens course codes without mixing up departments that share a number", () => {
    expect(formatShortCourseCode("CMSC 121")).toBe("121");
    expect(formatShortCourseCode("Stat 121")).toBe("S121");
    expect(formatShortCourseCode("Math 120")).toBe("M120");
    expect(formatShortCourseCode("CMSC 128.1")).toBe("128.1");
    expect(formatShortCourseCode("Thesis")).toBe("Thesis");
  });

  it("formats requirement titles with section prefix without duplicating", () => {
    expect(formatRequirementTitle("LEC Exam #1", "Lec")).toBe("LEC - Exam #1");
    expect(formatRequirementTitle("Exam #1", "Lec")).toBe("LEC - Exam #1");
    expect(formatRequirementTitle("MP1", "Lab 1A")).toBe("LAB 1A - MP1");
    expect(formatRequirementTitle("Start of Classes", null)).toBe(
      "Start of Classes"
    );
  });

  it("hides archived courses from sidebar filters while keeping their deadlines visible on the board", () => {
    const archivedCourse: Course = {
      id: "c-archived",
      semester_id: "sem-1",
      code: "CMSC 199",
      nickname: "Seminar",
      title: "Undergraduate Seminar",
      track: "both",
      color_token: "slate",
      sort_order: 4,
      is_active: false,
    };
    const allCourses = [...COURSES, archivedCourse];
    const sidebarCourses = filterCoursesForTab(allCourses, "all", false, []);
    expect(sidebarCourses.some((c) => c.id === "c-archived")).toBe(false);

    const archivedDeadline = makeItem({
      id: "arch-dl-1",
      course_id: "c-archived",
      title: "Archived Subject Talk",
    });
    const visible = filterDeadlines([archivedDeadline], allCourses, {
      trackTab: "all",
      sharedOnly: false,
      courseId: "all",
      category: "all",
      searchQuery: "CMSC 199",
    });
    expect(visible.map((d) => d.id)).toEqual(["arch-dl-1"]);
  });

  it("formats mobile row dates with full month and weekday names", () => {
    expect(
      formatMobileRowDate({
        date_precision: "exact",
        start_at: "2027-02-05T17:00:00+08:00",
        end_at: "2027-02-05T19:00:00+08:00",
        custom_date_text: null,
      })
    ).toBe("February 5, Friday");

    expect(
      formatMobileRowDate({
        date_precision: "approximate",
        start_at: "2027-02-18T00:00:00+08:00",
        end_at: null,
        custom_date_text: null,
      })
    ).toBe("Around February 18");

    expect(
      formatMobileRowDate({
        date_precision: "range",
        start_at: "2027-02-22T00:00:00+08:00",
        end_at: "2027-02-26T23:59:59+08:00",
        custom_date_text: null,
      })
    ).toBe("February 22–26");

    expect(
      formatMobileRowDate({
        date_precision: "tba",
        start_at: null,
        end_at: null,
        custom_date_text: null,
      })
    ).toBe("Date TBA");
  });
});

describe("buildDeadlineUpdateSummary", () => {
  const courseMap = new Map([
    ["c-shared", "CMSC 121"],
    ["c-hi", "CMSC 127"],
  ]);

  const base = {
    title: "Activity #1",
    course_id: "c-shared",
    section_label: "Lab 1A",
    category: "task" as const,
    track: "both" as const,
    date_precision: "exact" as const,
    start_at: "2027-02-19T16:59:00+08:00",
    end_at: null,
    is_all_day: false,
    custom_date_text: null,
    description: null,
    reference_url: null,
  };

  it("summarizes same-day time changes concisely", () => {
    expect(
      buildDeadlineUpdateSummary(
        base,
        { ...base, start_at: "2027-02-19T23:59:00+08:00" },
        courseMap
      )
    ).toBe("Updated schedule from 4:59 PM to 11:59 PM");
  });

  it("summarizes same-day exam time-range changes cleanly", () => {
    const examBase = {
      ...base,
      category: "exam" as const,
      start_at: "2027-02-05T17:00:00+08:00",
      end_at: "2027-02-05T19:00:00+08:00",
    };
    expect(
      buildDeadlineUpdateSummary(
        examBase,
        {
          ...examBase,
          start_at: "2027-02-05T17:30:00+08:00",
          end_at: "2027-02-05T19:30:00+08:00",
        },
        courseMap
      )
    ).toBe("Updated schedule from 5:00 PM–7:00 PM to 5:30 PM–7:30 PM");
  });

  it("includes dates when schedule moves across days", () => {
    expect(
      buildDeadlineUpdateSummary(
        base,
        { ...base, start_at: "2027-02-21T23:59:00+08:00" },
        courseMap
      )
    ).toBe("Updated schedule from Feb 19, 4:59 PM to Feb 21, 11:59 PM");
  });

  it("describes multiple field edits line-by-line", () => {
    expect(
      buildDeadlineUpdateSummary(
        base,
        {
          ...base,
          title: "Lab Exercise #1",
          course_id: "c-hi",
          category: "exam",
          description: "Bring bluebook",
        },
        courseMap
      )
    ).toBe(
      [
        'Updated title from "Activity #1" to "Lab Exercise #1"',
        "Updated subject from CMSC 121 to CMSC 127",
        "Updated category from Deadline to Exam",
        'Added note: "Bring bluebook"',
      ].join("\n")
    );
  });

  it("returns null when no tracked fields changed", () => {
    expect(buildDeadlineUpdateSummary(base, { ...base }, courseMap)).toBeNull();
  });
});

describe("parseUpdateHistoryLine", () => {
  it("emphasizes old and new schedule values", () => {
    expect(
      parseUpdateHistoryLine(
        "Updated schedule from 6:00 AM–9:00 AM to 10:00 AM–1:00 PM"
      )
    ).toEqual([
      { text: "Updated schedule from " },
      { text: "6:00 AM–9:00 AM", emphasize: true },
      { text: " to " },
      { text: "10:00 AM–1:00 PM", emphasize: true },
    ]);
  });

  it("emphasizes quoted title values", () => {
    expect(
      parseUpdateHistoryLine(
        'Updated title from "Activity #1" to "Lab Exercise #1"'
      )
    ).toEqual([
      { text: "Updated title from " },
      { text: '"Activity #1"', emphasize: true },
      { text: " to " },
      { text: '"Lab Exercise #1"', emphasize: true },
    ]);
  });

  it("emphasizes subject, category, track, and section from/to values", () => {
    expect(
      parseUpdateHistoryLine("Updated subject from CMSC 121 to CMSC 135")
    ).toEqual([
      { text: "Updated subject from " },
      { text: "CMSC 121", emphasize: true },
      { text: " to " },
      { text: "CMSC 135", emphasize: true },
    ]);
    expect(
      parseUpdateHistoryLine("Updated category from Deadline to Exam")
    ).toEqual([
      { text: "Updated category from " },
      { text: "Deadline", emphasize: true },
      { text: " to " },
      { text: "Exam", emphasize: true },
    ]);
    expect(
      parseUpdateHistoryLine(
        "Updated track from Health Informatics to Both Tracks"
      )
    ).toEqual([
      { text: "Updated track from " },
      { text: "Health Informatics", emphasize: true },
      { text: " to " },
      { text: "Both Tracks", emphasize: true },
    ]);
    expect(parseUpdateHistoryLine("Updated section from 1A to 1B")).toEqual([
      { text: "Updated section from " },
      { text: "1A", emphasize: true },
      { text: " to " },
      { text: "1B", emphasize: true },
    ]);
  });

  it("emphasizes single-value section and note updates", () => {
    expect(parseUpdateHistoryLine("Set section to 1A")).toEqual([
      { text: "Set section to " },
      { text: "1A", emphasize: true },
    ]);
    expect(parseUpdateHistoryLine("Cleared section (was 1A)")).toEqual([
      { text: "Cleared section (was " },
      { text: "1A", emphasize: true },
      { text: ")" },
    ]);
    expect(parseUpdateHistoryLine('Added note: "Bring bluebook"')).toEqual([
      { text: "Added note: " },
      { text: '"Bring bluebook"', emphasize: true },
    ]);
  });

  it("leaves plain summary lines unemphasized", () => {
    expect(parseUpdateHistoryLine("Updated notes")).toEqual([
      { text: "Updated notes" },
    ]);
    expect(parseUpdateHistoryLine("Added reference link")).toEqual([
      { text: "Added reference link" },
    ]);
  });
});

describe("normalizeBoardScale", () => {
  it("returns valid scale values and falls back to default", () => {
    expect(normalizeBoardScale("sm")).toBe("sm");
    expect(normalizeBoardScale("md")).toBe("md");
    expect(normalizeBoardScale("lg")).toBe("lg");
    expect(normalizeBoardScale(null)).toBe(DEFAULT_BOARD_SCALE);
    expect(normalizeBoardScale(undefined)).toBe(DEFAULT_BOARD_SCALE);
    expect(normalizeBoardScale("xl")).toBe(DEFAULT_BOARD_SCALE);
    expect(DEFAULT_BOARD_SCALE).toBe("md");
  });
});

describe("normalizeBoardLayout", () => {
  it("only accepts compact and treats anything else as default", () => {
    expect(normalizeBoardLayout("compact")).toBe("compact");
    expect(normalizeBoardLayout("default")).toBe("default");
    expect(normalizeBoardLayout(null)).toBe("default");
    expect(normalizeBoardLayout(undefined)).toBe("default");
    expect(normalizeBoardLayout("tiny")).toBe("default");
  });
});
