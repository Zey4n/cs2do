import {
  MAX_PENDING_PER_USER,
  PRESTIGE_APPROVE_DELTA,
  PRESTIGE_REJECT_DELTA,
  buildDeadlineUpdateSummary,
  isAdmin,
  isModerator,
  isUserTrusted,
} from "@/lib/filters";
import { findPossibleDuplicates } from "@/lib/submissions";
import { UPM_CURRICULUM_PRESETS } from "@/lib/constants/curriculum";
import { DEFAULT_THEME_ID } from "@/lib/constants/themes";
import {
  DEMO_PERSONAS,
  type DemoPersonaId,
  type DemoState,
  type RemovedDemoMember,
  createInitialDemoState,
} from "@/lib/data/demo-seed";
import type {
  AllowlistEntry,
  BoardScale,
  ColorToken,
  Course,
  CreateDeadlineInput,
  Deadline,
  DeadlineUpdateEntry,
  ModerationDeadline,
  PublicDeadline,
  SaveOnboardingInput,
  SubmissionStatus,
  ThemeId,
  Track,
  UserCourseEnrollment,
  UserProfile,
  UserRole,
} from "@/types/cs2do";

const DEMO_STORAGE_KEY = "cs2do_demo_state_v1";

export function loadDemoState(): DemoState {
  if (typeof window === "undefined") {
    return createInitialDemoState();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoState();
      saveDemoState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed.semester || !Array.isArray(parsed.deadlines)) {
      return createInitialDemoState();
    }
    return parsed;
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
}

export function resetDemoState(): DemoState {
  const initial = createInitialDemoState();
  saveDemoState(initial);
  return initial;
}

export function getActiveDemoUser(state: DemoState): UserProfile | null {
  const persona = DEMO_PERSONAS.find((p) => p.id === state.activePersona);
  if (!persona?.profileId) return null;
  return state.profiles.find((u) => u.id === persona.profileId) ?? null;
}

export function switchDemoPersona(
  state: DemoState,
  personaId: DemoPersonaId
): DemoState {
  const next: DemoState = { ...state, activePersona: personaId };
  saveDemoState(next);
  return next;
}

export function projectPublicDeadlines(state: DemoState): PublicDeadline[] {
  const profilesById = new Map(state.profiles.map((p) => [p.id, p]));
  return state.deadlines
    .filter((d) => d.status === "approved")
    .map((d) => {
      const author = d.created_by ? profilesById.get(d.created_by) : null;
      return {
        id: d.id,
        semester_id: d.semester_id,
        course_id: d.course_id,
        title: d.title,
        group_label: d.group_label,
        section_label: d.section_label,
        description: d.description,
        category: d.category,
        track: d.track,
        date_precision: d.date_precision,
        start_at: d.start_at,
        end_at: d.end_at,
        is_all_day: d.is_all_day,
        custom_date_text: d.custom_date_text,
        reference_url: d.reference_url,
        is_anonymous: d.is_anonymous,
        created_at: d.created_at,
        updated_at: d.updated_at,
        update_history: d.update_history ?? [],
        author_display_name: d.is_anonymous
          ? "Anonymous"
          : (author?.display_name ??
              (d.created_by ? "Blockmate" : "UPM Academic Calendar")),
        author_avatar_url: d.is_anonymous ? null : (author?.avatar_url ?? null),
      };
    });
}

export function projectModerationDeadlines(state: DemoState): ModerationDeadline[] {
  const profilesById = new Map(state.profiles.map((p) => [p.id, p]));
  const approved = state.deadlines.filter((d) => d.status === "approved");
  return state.deadlines
    .map((d) => {
      const author = d.created_by ? profilesById.get(d.created_by) : null;
      return {
        ...d,
        author_display_name:
          author?.display_name ??
          (d.created_by ? "Removed member" : "UPM Academic Calendar"),
        author_email: author?.email ?? "",
        author_prestige: author?.prestige_score ?? 0,
        author_is_trusted: isUserTrusted(author),
        possible_duplicates:
          d.status === "pending" ? findPossibleDuplicates(d, approved) : [],
      };
    })
    .sort((a, b) => {
      if (a.status === "pending" && b.status !== "pending") return -1;
      if (b.status === "pending" && a.status !== "pending") return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
}

export function createDemoDeadline(
  state: DemoState,
  input: CreateDeadlineInput
): { nextState: DemoState; created: Deadline } {
  const user = getActiveDemoUser(state);
  if (!user) {
    throw new Error("Sign in (or select a student persona) to submit a deadline.");
  }

  const isAllowlisted = state.allowlist.some(
    (entry) => entry.email.toLowerCase() === user.email.toLowerCase()
  );
  if (!isAllowlisted) {
    throw new Error("Your email is not on the block allowlist.");
  }

  const trusted = isUserTrusted(user);
  if (!trusted) {
    const openPending = state.deadlines.filter(
      (d) => d.created_by === user.id && d.status === "pending"
    ).length;
    if (openPending >= MAX_PENDING_PER_USER) {
      throw new Error(
        `Pending submission limit reached (max ${MAX_PENDING_PER_USER} pending deadlines).`
      );
    }
  }

  const now = new Date().toISOString();
  const created: Deadline = {
    id: `dl-${crypto.randomUUID()}`,
    semester_id: input.semester_id,
    course_id: input.course_id,
    title: input.title.trim(),
    group_label: input.group_label?.trim() || null,
    section_label: input.section_label?.trim() || null,
    description: input.description?.trim() || null,
    category: input.category,
    track: input.track,
    date_precision: input.date_precision,
    start_at: input.start_at || null,
    end_at: input.end_at || null,
    is_all_day: input.is_all_day,
    custom_date_text: input.custom_date_text?.trim() || null,
    reference_url: input.reference_url?.trim() || null,
    is_anonymous: input.is_anonymous,
    status: trusted ? "approved" : "pending",
    rejection_reason: null,
    created_by: user.id,
    reviewed_by: trusted ? user.id : null,
    reviewed_at: trusted ? now : null,
    created_at: now,
    updated_at: now,
  };

  const nextState: DemoState = {
    ...state,
    deadlines: [created, ...state.deadlines],
  };
  saveDemoState(nextState);
  return { nextState, created };
}

export function updateDemoDeadline(
  state: DemoState,
  deadlineId: string,
  input: CreateDeadlineInput
): DemoState {
  const user = getActiveDemoUser(state);
  if (!user) throw new Error("Sign in required.");

  const target = state.deadlines.find((d) => d.id === deadlineId);
  if (!target) throw new Error("Deadline not found.");

  const canEdit =
    isModerator(user) ||
    (target.created_by === user.id &&
      (target.status === "pending" || isUserTrusted(user)));

  if (!canEdit) {
    throw new Error("You do not have permission to edit this deadline.");
  }

  const now = new Date().toISOString();
  const nextTitle = input.title.trim();
  const nextSection = input.section_label?.trim() || null;
  const nextDesc = input.description?.trim() || null;
  const nextStart = input.start_at || null;
  const nextEnd = input.end_at || null;
  const nextCustomDate = input.custom_date_text?.trim() || null;
  const nextRefUrl = input.reference_url?.trim() || null;

  const courseCodeById = new Map(state.courses.map((c) => [c.id, c.code]));
  const isHiddenAuthor =
    target.is_anonymous && target.created_by === user.id;
  const summary = buildDeadlineUpdateSummary(
    target,
    {
      title: nextTitle,
      course_id: input.course_id,
      section_label: nextSection,
      category: input.category,
      track: input.track,
      date_precision: input.date_precision,
      start_at: nextStart,
      end_at: nextEnd,
      is_all_day: input.is_all_day,
      custom_date_text: nextCustomDate,
      description: nextDesc,
      reference_url: nextRefUrl,
    },
    courseCodeById
  );

  const nextHistory: DeadlineUpdateEntry[] = summary
    ? [
        {
          updated_at: now,
          updated_by_name:
            isHiddenAuthor || input.edit_anonymously
              ? "Anonymous"
              : user.display_name,
          summary,
        },
        ...(target.update_history ?? []),
      ].slice(0, 50)
    : target.update_history ?? [];

  const nextState: DemoState = {
    ...state,
    deadlines: state.deadlines.map((d) =>
      d.id === deadlineId
        ? {
            ...d,
            course_id: input.course_id,
            title: nextTitle,
            group_label: input.group_label?.trim() || null,
            section_label: nextSection,
            description: nextDesc,
            category: input.category,
            track: input.track,
            date_precision: input.date_precision,
            start_at: nextStart,
            end_at: nextEnd,
            is_all_day: input.is_all_day,
            custom_date_text: nextCustomDate,
            reference_url: nextRefUrl,
            is_anonymous: d.is_anonymous,
            updated_at: now,
            update_history: nextHistory,
          }
        : d
    ),
  };
  saveDemoState(nextState);
  return nextState;
}

export function deleteDemoDeadline(state: DemoState, deadlineId: string): DemoState {
  const user = getActiveDemoUser(state);
  if (!user) throw new Error("Sign in required.");

  const target = state.deadlines.find((d) => d.id === deadlineId);
  if (!target) throw new Error("Deadline not found.");

  const canDelete =
    isModerator(user) ||
    (target.created_by === user.id &&
      (target.status === "pending" || isUserTrusted(user)));

  if (!canDelete) {
    throw new Error("You do not have permission to delete this deadline.");
  }

  const nextState: DemoState = {
    ...state,
    deadlines: state.deadlines.filter((d) => d.id !== deadlineId),
  };
  saveDemoState(nextState);
  return nextState;
}

export function reviewDemoDeadline(
  state: DemoState,
  deadlineId: string,
  decision: Extract<SubmissionStatus, "approved" | "rejected">,
  reason?: string
): DemoState {
  const reviewer = getActiveDemoUser(state);
  if (!isModerator(reviewer)) {
    throw new Error("Only admins and block reps can moderate deadlines.");
  }

  const target = state.deadlines.find((d) => d.id === deadlineId);
  if (!target) throw new Error("Deadline not found.");

  let delta = 0;
  if (target.status === "pending" && decision === "approved") {
    delta = PRESTIGE_APPROVE_DELTA;
  } else if (
    (target.status === "pending" || target.status === "approved") &&
    decision === "rejected"
  ) {
    delta = PRESTIGE_REJECT_DELTA;
  }

  const now = new Date().toISOString();
  const nextState: DemoState = {
    ...state,
    deadlines: state.deadlines.map((d) =>
      d.id === deadlineId
        ? {
            ...d,
            status: decision,
            rejection_reason: decision === "rejected" ? reason?.trim() || null : null,
            reviewed_by: reviewer?.id ?? null,
            reviewed_at: now,
            updated_at: now,
          }
        : d
    ),
    profiles: state.profiles.map((p) =>
      p.id === target.created_by
        ? { ...p, prestige_score: Math.max(0, p.prestige_score + delta) }
        : p
    ),
  };

  saveDemoState(nextState);
  return nextState;
}

export function upsertDemoCourse(
  state: DemoState,
  course: {
    id?: string;
    code: string;
    nickname: string | null;
    title: string;
    track: Track;
    color_token: ColorToken;
  }
): DemoState {
  const reviewer = getActiveDemoUser(state);
  if (!isModerator(reviewer)) {
    throw new Error("Only admins and block reps can manage courses.");
  }

  const normalizedCode = course.code.trim();
  const existingIdx = course.id
    ? state.courses.findIndex((c) => c.id === course.id)
    : state.courses.findIndex(
        (c) => c.code.toLowerCase() === normalizedCode.toLowerCase()
      );

  let nextCourses: Course[];
  if (existingIdx >= 0) {
    nextCourses = state.courses.map((c, idx) =>
      idx === existingIdx
          ? {
              ...c,
              code: normalizedCode,
              nickname: course.nickname?.trim() || null,
              title: course.title.trim(),
              track: course.track,
              color_token: course.color_token,
              is_active: true,
            }
          : c
      );
    } else {
      nextCourses = [
        ...state.courses,
        {
          id: `course-${normalizedCode.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          semester_id: state.semester.id,
          code: normalizedCode,
          nickname: course.nickname?.trim() || null,
          title: course.title.trim(),
          track: course.track,
          color_token: course.color_token,
          sort_order: state.courses.length + 1,
          is_active: true,
        },
      ];
    }

  const nextState = { ...state, courses: nextCourses };
  saveDemoState(nextState);
  return nextState;
}

export function deleteDemoCourse(state: DemoState, courseId: string): DemoState {
  const reviewer = getActiveDemoUser(state);
  if (!isModerator(reviewer)) {
    throw new Error("Only admins and block reps can manage courses.");
  }
  const nextState: DemoState = {
    ...state,
    courses: state.courses.map((c) =>
      c.id === courseId ? { ...c, is_active: false } : c
    ),
  };
  saveDemoState(nextState);
  return nextState;
}

export function loadCurriculumPresetIntoDemo(
  state: DemoState,
  presetId: string
): DemoState {
  const reviewer = getActiveDemoUser(state);
  if (!isModerator(reviewer)) {
    throw new Error("Only admins and block reps can import curriculum presets.");
  }
  const preset = UPM_CURRICULUM_PRESETS.find((p) => p.id === presetId);
  if (!preset) throw new Error("Preset not found.");

  const existingByCode = new Map(
    state.courses.map((c) => [c.code.trim().toLowerCase(), c])
  );
  const presetCodes = new Set(
    preset.courses.map((c) => c.code.trim().toLowerCase())
  );

  const updatedCourses: Course[] = preset.courses.map((c, idx) => {
    const existing = existingByCode.get(c.code.trim().toLowerCase());
    return {
      id:
        existing?.id ??
        `course-${c.code.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      semester_id: state.semester.id,
      code: c.code,
      nickname: c.nickname,
      title: c.title,
      track: c.track,
      color_token: c.color_token,
      sort_order: idx + 1,
      is_active: true,
    };
  });

  const archivedCourses: Course[] = state.courses
    .filter((c) => !presetCodes.has(c.code.trim().toLowerCase()))
    .map((c) => ({ ...c, is_active: false }));

  const nextState: DemoState = {
    ...state,
    courses: [...updatedCourses, ...archivedCourses],
  };
  saveDemoState(nextState);
  return nextState;
}

/** Adds an entry, bringing back the member's data if they were removed. */
function addDemoAllowlistEntry(
  state: DemoState,
  entry: AllowlistEntry
): DemoState {
  const removedMembers = state.removedMembers ?? [];
  const removed = removedMembers.find((m) => m.email === entry.email);
  const nextState: DemoState = {
    ...state,
    allowlist: [entry, ...state.allowlist],
    removedMembers: removedMembers.filter((m) => m !== removed),
  };
  if (!removed?.profile) return nextState;
  return {
    ...nextState,
    profiles: [
      ...state.profiles,
      { ...removed.profile, role: entry.default_role },
    ],
    userCoursesByUserId: {
      ...state.userCoursesByUserId,
      [removed.profile.id]: removed.userCourses,
    },
  };
}

export function importDemoAllowlist(
  state: DemoState,
  rawEmails: string,
  defaultTrack: Track,
  defaultRole: UserRole
): { nextState: DemoState; addedCount: number; skipped: string[] } {
  const reviewer = getActiveDemoUser(state);
  if (!isModerator(reviewer)) {
    throw new Error("Only admins and block reps can manage the block allowlist.");
  }

  const tokens = rawEmails
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const existing = new Set(state.allowlist.map((a) => a.email.toLowerCase()));
  const newEntries: AllowlistEntry[] = [];
  const skipped: string[] = [];

  if (defaultRole === "admin") {
    throw new Error("Admin role can only be granted directly in Supabase.");
  }

  const effectiveRole: UserRole =
    isAdmin(reviewer) && defaultRole === "block_rep" ? "block_rep" : "student";

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  for (const email of tokens) {
    if (!emailRegex.test(email)) {
      skipped.push(email);
      continue;
    }
    if (existing.has(email)) continue;
    existing.add(email);
    newEntries.push({
      email,
      default_track: defaultTrack,
      default_role: effectiveRole,
      created_at: new Date().toISOString(),
    });
  }

  const nextState = newEntries.reduce(addDemoAllowlistEntry, state);
  saveDemoState(nextState);
  return { nextState, addedCount: newEntries.length, skipped };
}

export function removeDemoAllowlistEntry(
  state: DemoState,
  email: string
): DemoState {
  const reviewer = getActiveDemoUser(state);
  if (!isModerator(reviewer)) {
    throw new Error("Only Moderators and Admins can remove allowlist entries.");
  }

  const normalized = email.trim().toLowerCase();
  if (reviewer && normalized === reviewer.email.trim().toLowerCase()) {
    throw new Error("You cannot remove your own allowlist entry.");
  }

  const target = state.allowlist.find(
    (entry) => entry.email.toLowerCase() === normalized
  );
  const matchedProfile = state.profiles.find(
    (p) => p.email.toLowerCase() === normalized
  );
  const effectiveRole = matchedProfile?.role ?? target?.default_role;

  if (effectiveRole === "admin") {
    throw new Error("Admin accounts are locked and cannot be removed.");
  }
  if (!isAdmin(reviewer) && effectiveRole !== "student") {
    throw new Error("Moderators can only remove User-level allowlist entries.");
  }

  if (!target) return state;

  const removed: RemovedDemoMember = {
    email: normalized,
    display_name: matchedProfile?.display_name ?? null,
    role: effectiveRole ?? "student",
    removed_at: new Date().toISOString(),
    allowlistEntry: target,
    profile: matchedProfile ?? null,
    userCourses: matchedProfile
      ? state.userCoursesByUserId?.[matchedProfile.id] ?? []
      : [],
  };

  const nextUserCourses = matchedProfile
    ? Object.fromEntries(
        Object.entries(state.userCoursesByUserId ?? {}).filter(
          ([userId]) => userId !== matchedProfile.id
        )
      )
    : state.userCoursesByUserId;

  const nextState: DemoState = {
    ...state,
    allowlist: state.allowlist.filter(
      (entry) => entry.email.toLowerCase() !== normalized
    ),
    profiles: state.profiles.filter(
      (p) => p.email.toLowerCase() !== normalized
    ),
    userCoursesByUserId: nextUserCourses,
    removedMembers: [
      removed,
      ...(state.removedMembers ?? []).filter((m) => m.email !== normalized),
    ],
  };
  saveDemoState(nextState);
  return nextState;
}

function findRemovedDemoMember(
  state: DemoState,
  email: string
): RemovedDemoMember {
  const reviewer = getActiveDemoUser(state);
  const member = state.removedMembers?.find(
    (m) => m.email === email.trim().toLowerCase()
  );
  if (
    !member ||
    !isModerator(reviewer) ||
    (member.role !== "student" && !isAdmin(reviewer))
  ) {
    throw new Error("This member can no longer be restored.");
  }
  return member;
}

export function restoreRemovedDemoMember(
  state: DemoState,
  email: string
): DemoState {
  const member = findRemovedDemoMember(state, email);
  const nextState = addDemoAllowlistEntry(state, {
    ...member.allowlistEntry,
    email: member.email,
    default_role: member.role,
  });
  saveDemoState(nextState);
  return nextState;
}

export function forgetRemovedDemoMember(
  state: DemoState,
  email: string
): DemoState {
  const member = findRemovedDemoMember(state, email);
  const nextState: DemoState = {
    ...state,
    removedMembers: state.removedMembers?.filter((m) => m !== member),
  };
  saveDemoState(nextState);
  return nextState;
}

export function toggleDemoManualTrust(
  state: DemoState,
  profileId: string
): DemoState {
  const reviewer = getActiveDemoUser(state);
  if (!isAdmin(reviewer)) {
    throw new Error("Only Admins can update trust status.");
  }
  const target = state.profiles.find((p) => p.id === profileId);
  if (target?.role === "admin" || target?.role === "block_rep") {
    throw new Error(
      "Admin and Moderator accounts are automatically trusted."
    );
  }
  const nextState: DemoState = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === profileId ? { ...p, manual_trusted: !p.manual_trusted } : p
    ),
  };
  saveDemoState(nextState);
  return nextState;
}

export function getDemoUserCourses(
  state: DemoState,
  userId: string | null | undefined
): UserCourseEnrollment[] {
  if (!userId) return [];
  return state.userCoursesByUserId?.[userId] ?? [];
}

export function saveDemoOnboarding(
  state: DemoState,
  input: SaveOnboardingInput
): DemoState {
  const user = getActiveDemoUser(state);
  if (!user) throw new Error("Select a student persona first.");

  const nextState: DemoState = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === user.id
        ? {
            ...p,
            first_name: input.first_name.trim(),
            track: input.track,
            theme: input.theme ?? p.theme ?? DEFAULT_THEME_ID,
            board_layout: input.board_layout ?? p.board_layout,
            onboarding_semester_id: input.semester_id,
          }
        : p
    ),
    userCoursesByUserId: {
      ...(state.userCoursesByUserId ?? {}),
      [user.id]: input.enrollments,
    },
  };
  saveDemoState(nextState);
  return nextState;
}

export function updateDemoUserTheme(
  state: DemoState,
  theme: ThemeId
): DemoState {
  const user = getActiveDemoUser(state);
  if (!user) return state;

  const nextState: DemoState = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === user.id ? { ...p, theme } : p
    ),
  };
  saveDemoState(nextState);
  return nextState;
}

export function updateDemoUserBoardScale(
  state: DemoState,
  input: { list_scale?: BoardScale; calendar_scale?: BoardScale }
): DemoState {
  const user = getActiveDemoUser(state);
  if (!user) return state;

  const nextState: DemoState = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === user.id
        ? {
            ...p,
            list_scale: input.list_scale ?? p.list_scale,
            calendar_scale: input.calendar_scale ?? p.calendar_scale,
          }
        : p
    ),
  };
  saveDemoState(nextState);
  return nextState;
}

export function markDemoNotificationsSeen(
  state: DemoState,
  seenAtIso: string
): DemoState {
  const user = getActiveDemoUser(state);
  if (!user) return state;

  const nextState: DemoState = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === user.id ? { ...p, notifications_seen_at: seenAtIso } : p
    ),
  };
  saveDemoState(nextState);
  return nextState;
}

export function updateDemoUserRole(
  state: DemoState,
  profileId: string,
  role: UserRole
): DemoState {
  const reviewer = getActiveDemoUser(state);
  if (!isAdmin(reviewer)) {
    throw new Error("Only Admins can update member roles.");
  }
  if (role === "admin") {
    throw new Error("Admin role can only be granted directly in Supabase.");
  }
  const target = state.profiles.find((p) => p.id === profileId);
  if (target?.role === "admin") {
    throw new Error("Admin accounts are locked and cannot be demoted.");
  }
  const nextState: DemoState = {
    ...state,
    profiles: state.profiles.map((p) =>
      p.id === profileId ? { ...p, role } : p
    ),
  };
  saveDemoState(nextState);
  return nextState;
}
