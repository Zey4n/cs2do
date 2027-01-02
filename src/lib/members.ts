import { PRESTIGE_AUTO_APPROVE_THRESHOLD, isModerator } from "@/lib/filters";
import type { AllowlistEntry, UserProfile, UserRole } from "@/types/cs2do";

export type MemberFilter = "all" | "moderators" | "not_signed_in";

export interface MemberRow {
  email: string;
  role: UserRole;
  /** Null until they sign in for the first time. */
  profile: UserProfile | null;
  isAllowlisted: boolean;
}

/** One row per person: signed-in members first, then emails still waiting. */
export function buildMemberRows(
  profiles: UserProfile[],
  allowlist: AllowlistEntry[]
): MemberRow[] {
  const allowlisted = new Set(allowlist.map((e) => e.email.toLowerCase()));
  const signedIn = new Set(profiles.map((p) => p.email.toLowerCase()));

  return [
    ...profiles.map((profile) => ({
      email: profile.email,
      role: profile.role,
      profile,
      isAllowlisted: allowlisted.has(profile.email.toLowerCase()),
    })),
    ...allowlist
      .filter((entry) => !signedIn.has(entry.email.toLowerCase()))
      .map((entry) => ({
        email: entry.email,
        role: entry.default_role,
        profile: null,
        isAllowlisted: true,
      })),
  ];
}

export function filterMemberRows(
  rows: MemberRow[],
  filter: MemberFilter,
  query = ""
): MemberRow[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (filter === "moderators" && row.role === "student") return false;
    if (filter === "not_signed_in" && row.profile) return false;
    return (
      !needle ||
      row.email.toLowerCase().includes(needle) ||
      Boolean(row.profile?.display_name.toLowerCase().includes(needle))
    );
  });
}

/** Why a member's posts skip review, or "none" if they still need approval. */
export type TrustSource = "role" | "manual" | "prestige" | "none";

export function getTrustSource(profile: UserProfile): TrustSource {
  if (isModerator(profile)) return "role";
  if (profile.manual_trusted) return "manual";
  if (profile.prestige_score >= PRESTIGE_AUTO_APPROVE_THRESHOLD) {
    return "prestige";
  }
  return "none";
}
