import { describe, expect, it } from "vitest";
import { createInitialDemoState } from "@/lib/data/demo-seed";
import {
  buildMySubmissions,
  findPossibleDuplicates,
  MAX_REJECTION_REASON_LENGTH,
  REJECTION_REASON_PRESETS,
} from "@/lib/submissions";
import type { Deadline } from "@/types/cs2do";

const NOW = new Date("2027-02-20T04:00:00Z");
const base = createInitialDemoState().deadlines[0];

function post(overrides: Partial<Deadline>): Deadline {
  return {
    ...base,
    status: "pending",
    rejection_reason: null,
    reviewed_at: null,
    created_at: "2027-02-18T04:00:00Z",
    ...overrides,
  };
}

describe("buildMySubmissions", () => {
  it("lists pending posts first, then rejected ones, without approved posts", () => {
    const result = buildMySubmissions(
      [
        post({ id: "approved", status: "approved" }),
        post({
          id: "rejected",
          status: "rejected",
          rejection_reason: "Wrong date or time",
          reviewed_at: "2027-02-19T04:00:00Z",
        }),
        post({ id: "older" }),
        post({ id: "newer", created_at: "2027-02-19T04:00:00Z" }),
      ],
      NOW
    );

    expect(result.map((p) => p.id)).toEqual(["newer", "older", "rejected"]);
    expect(result[2].rejection_reason).toBe("Wrong date or time");
  });

  it("stops showing a rejected post after 30 days", () => {
    const rejected = (id: string, reviewed_at: string) =>
      post({ id, status: "rejected", reviewed_at });

    const result = buildMySubmissions(
      [
        rejected("29-days", "2027-01-22T04:00:00Z"),
        rejected("31-days", "2027-01-20T04:00:00Z"),
      ],
      NOW
    );

    expect(result.map((p) => p.id)).toEqual(["29-days"]);
  });

  it("never passes on who reviewed the post", () => {
    const [result] = buildMySubmissions(
      [post({ status: "rejected", reviewed_by: "mod", reviewed_at: NOW.toISOString() })],
      NOW
    );

    expect(result).not.toHaveProperty("reviewed_by");
    expect(result).not.toHaveProperty("created_by");
    expect(result.author_display_name).toBe("You");
  });

  it("offers preset reasons that fit the length limit", () => {
    for (const reason of REJECTION_REASON_PRESETS) {
      expect(reason.length).toBeLessThanOrEqual(MAX_REJECTION_REASON_LENGTH);
    }
  });
});

describe("findPossibleDuplicates", () => {
  const pending = post({
    id: "pending",
    course_id: "course-a",
    title: "Problem Set #1",
    section_label: null,
    start_at: "2027-02-10T15:59:00Z",
  });
  const ids = (...approved: Array<Partial<Deadline>>) =>
    findPossibleDuplicates(
      pending,
      approved.map((d, i) => post({ ...pending, id: `board-${i}`, ...d }))
    ).map((d) => d.id);

  it("flags the same subject on the same day, whatever the title", () => {
    expect(ids({ title: "PS1", start_at: "2027-02-10T01:00:00Z" })).toEqual([
      "board-0",
    ]);
  });

  it("flags the same title close by, ignoring case and punctuation", () => {
    const title = "problem set 1";
    expect(ids({ title, start_at: "2027-02-17T15:59:00Z" })).toHaveLength(1);
    expect(ids({ title, start_at: null })).toHaveLength(1);
    expect(ids({ title, start_at: "2027-04-10T15:59:00Z" })).toHaveLength(0);
  });

  it("ignores other subjects, other sections, and itself", () => {
    expect(ids({ course_id: "course-b" })).toHaveLength(0);
    expect(ids({ id: "pending" })).toHaveLength(0);
    expect(
      findPossibleDuplicates({ ...pending, section_label: "Lab 1A" }, [
        post({ ...pending, id: "other", section_label: "Lab 1B" }),
      ])
    ).toHaveLength(0);
  });
});
