import { describe, expect, it } from "vitest";
import {
  buildMemberRows,
  filterMemberRows,
  getTrustSource,
} from "@/lib/members";
import type { AllowlistEntry, UserProfile } from "@/types/cs2do";

function profile(overrides: Partial<UserProfile>): UserProfile {
  return {
    id: overrides.email ?? "id",
    email: "ana@up.edu.ph",
    display_name: "Ana Cruz",
    first_name: null,
    avatar_url: null,
    track: "hi",
    role: "student",
    prestige_score: 0,
    manual_trusted: false,
    onboarding_semester_id: null,
    created_at: "2027-01-01T00:00:00Z",
    ...overrides,
  };
}

function entry(
  email: string,
  default_role: AllowlistEntry["default_role"] = "student"
): AllowlistEntry {
  return {
    email,
    default_role,
    default_track: "both",
    created_at: "2027-01-01T00:00:00Z",
  };
}

const rows = buildMemberRows(
  [
    profile({}),
    profile({
      email: "Ben@up.edu.ph",
      display_name: "Ben Reyes",
      role: "block_rep",
    }),
    profile({ email: "admin@up.edu.ph", display_name: "Zed", role: "admin" }),
  ],
  [
    entry("ana@up.edu.ph"),
    entry("ben@up.edu.ph"),
    entry("carla@up.edu.ph"),
    entry("dan@up.edu.ph", "block_rep"),
  ]
);

describe("buildMemberRows", () => {
  it("lists each person once, matching emails in any letter case", () => {
    expect(rows.map((r) => r.email)).toEqual([
      "ana@up.edu.ph",
      "Ben@up.edu.ph",
      "admin@up.edu.ph",
      "carla@up.edu.ph",
      "dan@up.edu.ph",
    ]);
    expect(rows[1].isAllowlisted).toBe(true);
    expect(rows[2].isAllowlisted).toBe(false);
  });

  it("uses the signed-in role over the allowlist default", () => {
    expect(rows[1].role).toBe("block_rep");
    expect(rows[4].role).toBe("block_rep");
  });
});

describe("filterMemberRows", () => {
  it("filters by group", () => {
    expect(filterMemberRows(rows, "all")).toHaveLength(5);
    expect(
      filterMemberRows(rows, "moderators").map((r) => r.email)
    ).toEqual(["Ben@up.edu.ph", "admin@up.edu.ph", "dan@up.edu.ph"]);
    expect(
      filterMemberRows(rows, "not_signed_in").map((r) => r.email)
    ).toEqual(["carla@up.edu.ph", "dan@up.edu.ph"]);
  });

  it("searches names and emails within the group", () => {
    expect(filterMemberRows(rows, "all", " REYES ")).toHaveLength(1);
    expect(filterMemberRows(rows, "all", "carla@")).toHaveLength(1);
    expect(filterMemberRows(rows, "not_signed_in", "ana")).toHaveLength(0);
  });
});

describe("getTrustSource", () => {
  it("explains why posts skip review", () => {
    expect(getTrustSource(profile({ role: "block_rep" }))).toBe("role");
    expect(getTrustSource(profile({ role: "admin" }))).toBe("role");
    expect(getTrustSource(profile({ manual_trusted: true }))).toBe("manual");
    expect(getTrustSource(profile({ prestige_score: 30 }))).toBe("prestige");
    expect(getTrustSource(profile({ prestige_score: 29 }))).toBe("none");
  });
});
