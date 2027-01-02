import { describe, expect, it } from "vitest";
import {
  forgetRemovedDemoMember,
  getActiveDemoUser,
  importDemoAllowlist,
  loadDemoState,
  projectPublicDeadlines,
  removeDemoAllowlistEntry,
  restoreRemovedDemoMember,
  saveDemoOnboarding,
  updateDemoDeadline,
  updateDemoUserBoardScale,
} from "@/lib/data/demo-store";
import type { CreateDeadlineInput, Deadline } from "@/types/cs2do";

function setup() {
  const state = loadDemoState();
  const member = state.profiles.find(
    (p) =>
      p.role === "student" &&
      state.deadlines.some(
        (d) => d.created_by === p.id && d.status === "approved"
      )
  );
  if (!member) throw new Error("Demo data needs a student with a post.");
  return { state, member };
}

function toInput(deadline: Deadline, title: string): CreateDeadlineInput {
  return {
    semester_id: deadline.semester_id,
    course_id: deadline.course_id,
    title,
    group_label: deadline.group_label,
    section_label: deadline.section_label,
    description: deadline.description,
    category: deadline.category,
    track: deadline.track,
    date_precision: deadline.date_precision,
    start_at: deadline.start_at,
    end_at: deadline.end_at,
    is_all_day: deadline.is_all_day,
    custom_date_text: deadline.custom_date_text,
    reference_url: deadline.reference_url,
    is_anonymous: deadline.is_anonymous,
    edit_anonymously: false,
  };
}

describe("removeDemoAllowlistEntry", () => {
  it("removes the member but keeps the deadlines they posted", () => {
    const { state, member } = setup();
    const before = projectPublicDeadlines(state);
    const postedIds = state.deadlines
      .filter((d) => d.created_by === member.id && d.status === "approved")
      .map((d) => d.id);

    const next = removeDemoAllowlistEntry(state, member.email);
    const after = projectPublicDeadlines(next);

    expect(next.profiles.some((p) => p.id === member.id)).toBe(false);
    expect(next.allowlist.some((e) => e.email === member.email)).toBe(false);
    expect(after.map((d) => d.id)).toEqual(before.map((d) => d.id));
    for (const id of postedIds) {
      expect(["Blockmate", "Anonymous"]).toContain(
        after.find((d) => d.id === id)?.author_display_name
      );
    }
  });
});

describe("undoing a removal", () => {
  it("brings back the profile, subjects, and Prestige", () => {
    const { state, member } = setup();
    const removed = removeDemoAllowlistEntry(state, member.email);
    expect(removed.removedMembers?.map((m) => m.email)).toEqual([member.email]);

    const restored = restoreRemovedDemoMember(removed, member.email);

    expect(restored.profiles.find((p) => p.id === member.id)).toEqual(member);
    expect(restored.userCoursesByUserId[member.id] ?? []).toEqual(
      state.userCoursesByUserId[member.id] ?? []
    );
    expect(restored.allowlist.some((e) => e.email === member.email)).toBe(true);
    expect(restored.removedMembers).toEqual([]);
  });

  it("also happens when the email is added again", () => {
    const { state, member } = setup();
    const removed = removeDemoAllowlistEntry(state, member.email);

    const { nextState } = importDemoAllowlist(
      removed,
      member.email,
      "statcomp",
      "student"
    );

    expect(nextState.profiles.find((p) => p.id === member.id)).toEqual(member);
    expect(nextState.removedMembers).toEqual([]);
  });

  it("is no longer possible after the saved data is deleted", () => {
    const { state, member } = setup();
    const removed = removeDemoAllowlistEntry(state, member.email);
    const forgotten = forgetRemovedDemoMember(removed, member.email);

    expect(() => restoreRemovedDemoMember(forgotten, member.email)).toThrow();
  });
});

describe("updateDemoDeadline", () => {
  it("keeps the author hidden when they edit their own anonymous post", () => {
    const state = loadDemoState();
    const post = state.deadlines.find(
      (d) => d.is_anonymous && d.status === "pending" && d.created_by
    );
    if (!post) throw new Error("Demo data needs a pending anonymous post.");
    const asAuthor = { ...state, activePersona: "student_new" as const };

    const next = updateDemoDeadline(
      asAuthor,
      post.id,
      toInput(post, "Fixed title")
    );
    const updated = next.deadlines.find((d) => d.id === post.id);

    expect(updated?.title).toBe("Fixed title");
    expect(updated?.update_history?.at(-1)?.updated_by_name).toBe("Anonymous");
  });
});

describe("updateDemoUserBoardScale", () => {
  it("saves list_scale and calendar_scale independently on the active demo user", () => {
    const state = loadDemoState();
    const active = getActiveDemoUser(state);
    if (!active) throw new Error("Demo data needs an active user.");

    const withList = updateDemoUserBoardScale(state, { list_scale: "sm" });
    const afterList = getActiveDemoUser(withList);
    expect(afterList?.list_scale).toBe("sm");
    expect(afterList?.calendar_scale).toBeUndefined();

    const withCalendar = updateDemoUserBoardScale(withList, {
      calendar_scale: "lg",
    });
    const afterCalendar = getActiveDemoUser(withCalendar);
    expect(afterCalendar?.list_scale).toBe("sm");
    expect(afterCalendar?.calendar_scale).toBe("lg");
  });
});

describe("saveDemoOnboarding", () => {
  it("saves the board layout and keeps it when a later save leaves it out", () => {
    const state = loadDemoState();
    const input = {
      semester_id: state.semester.id,
      first_name: "Ana",
      track: "hi" as const,
      enrollments: [{ course_id: state.courses[0].id, section_label: null }],
    };

    const compact = saveDemoOnboarding(state, {
      ...input,
      board_layout: "compact",
    });
    expect(getActiveDemoUser(compact)?.board_layout).toBe("compact");

    const renamed = saveDemoOnboarding(compact, { ...input, first_name: "Bea" });
    expect(getActiveDemoUser(renamed)?.first_name).toBe("Bea");
    expect(getActiveDemoUser(renamed)?.board_layout).toBe("compact");
  });
});
