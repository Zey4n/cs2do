import { describe, expect, it } from "vitest";
import {
  filterCoursesForTab,
  filterDeadlines,
  formatListRowDate,
  formatListRowTime,
  formatMobileRowDate,
  formatRelativeCountdown,
  formatRequirementTitle,
  getGreetingFirstName,
  getRoleLabel,
  getSafeExternalUrl,
  groupDeadlinesByUrgency,
  isAdmin,
  isUserTrusted,
  matchesTrackTab,
  matchesUserSection,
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
      "Urgent / Today",
      "This Week",
      "Date TBA",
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

  it("formats compact mobile row dates for exact, approximate, range, and TBA", () => {
    expect(
      formatMobileRowDate({
        date_precision: "exact",
        start_at: "2027-02-05T17:00:00+08:00",
        end_at: "2027-02-05T19:00:00+08:00",
        custom_date_text: null,
      })
    ).toBe("Feb 5, Fri");

    expect(
      formatMobileRowDate({
        date_precision: "approximate",
        start_at: "2027-02-18T00:00:00+08:00",
        end_at: null,
        custom_date_text: null,
      })
    ).toBe("~Feb 18");

    expect(
      formatMobileRowDate({
        date_precision: "range",
        start_at: "2027-02-22T00:00:00+08:00",
        end_at: "2027-02-26T23:59:59+08:00",
        custom_date_text: null,
      })
    ).toBe("Feb 22–26");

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
