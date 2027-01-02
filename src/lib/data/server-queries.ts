import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import {
  ACTIVE_SEMESTER_ID,
  ACTIVE_SEMESTER_NAME,
} from "@/lib/constants/curriculum";
import { createInitialDemoState } from "@/lib/data/demo-seed";
import {
  getActiveDemoUser,
  getDemoUserCourses,
  projectModerationDeadlines,
  projectPublicDeadlines,
} from "@/lib/data/demo-store";
import { isModerator, isUserTrusted } from "@/lib/filters";
import {
  buildMySubmissions,
  findPossibleDuplicates,
  type MySubmissionRow,
} from "@/lib/submissions";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabasePublicClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import type {
  AllowlistEntry,
  Course,
  DataStoreSnapshot,
  ModerationDeadline,
  MySubmission,
  PublicDeadline,
  RemovedMember,
  Semester,
  UserCourseEnrollment,
  UserProfile,
} from "@/types/cs2do";

const SUPABASE_AUTH_COOKIE_RE = /^sb-[^=]+-auth-token(?:\.\d+)?$/;

export function hasSupabaseAuthCookie(
  cookieStore: Awaited<ReturnType<typeof cookies>>
): boolean {
  return cookieStore
    .getAll()
    .some((cookie) => SUPABASE_AUTH_COOKIE_RE.test(cookie.name));
}

async function fetchPublicBoardDataDirect(): Promise<{
  semester: Semester;
  courses: Course[];
  publicDeadlines: PublicDeadline[];
}> {
  const supabase = createSupabasePublicClient();

  const { data: semesterData } = await supabase
    .from("semesters")
    .select("*")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  const semester: Semester = (semesterData as Semester | null) ?? {
    id: ACTIVE_SEMESTER_ID,
    name: ACTIVE_SEMESTER_NAME,
    is_active: true,
    starts_at: "2027-01-18",
    ends_at: "2027-05-15",
  };

  const [{ data: coursesData }, { data: deadlinesData }] = await Promise.all([
    supabase
      .from("courses")
      .select("*")
      .eq("semester_id", semester.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("public_deadlines")
      .select("*")
      .eq("semester_id", semester.id)
      .order("start_at", { ascending: true, nullsFirst: false }),
  ]);

  return {
    semester,
    courses: (coursesData as Course[] | null) ?? [],
    publicDeadlines: (deadlinesData as PublicDeadline[] | null) ?? [],
  };
}

const getCachedPublicBoardData = unstable_cache(
  fetchPublicBoardDataDirect,
  ["cs2do-public-board"],
  { revalidate: 60, tags: ["board-data"] }
);

export async function getPublicBoardData(options?: {
  fresh?: boolean;
}): Promise<{
  semester: Semester;
  courses: Course[];
  publicDeadlines: PublicDeadline[];
}> {
  if (options?.fresh) {
    return fetchPublicBoardDataDirect();
  }
  return getCachedPublicBoardData();
}

/** The student's own pending and recently rejected posts. */
export async function fetchMySubmissions(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  semesterId: string
): Promise<MySubmission[]> {
  const { data } = await supabase
    .from("deadlines")
    .select(
      "id, semester_id, course_id, title, group_label, section_label, description, category, track, date_precision, start_at, end_at, is_all_day, custom_date_text, reference_url, is_anonymous, status, rejection_reason, reviewed_at, created_at, updated_at"
    )
    .eq("created_by", userId)
    .eq("semester_id", semesterId)
    .in("status", ["pending", "rejected"])
    .order("created_at", { ascending: false })
    .limit(30);

  return buildMySubmissions((data as MySubmissionRow[] | null) ?? []);
}

export async function getBoardSnapshot(
  authError?: string | null
): Promise<DataStoreSnapshot> {
  if (!isSupabaseConfigured()) {
    const demo = createInitialDemoState();
    const user = getActiveDemoUser(demo);
    return {
      mode: "demo",
      semester: demo.semester,
      courses: demo.courses,
      publicDeadlines: projectPublicDeadlines(demo),
      currentUser: user,
      userCourses: getDemoUserCourses(demo, user?.id),
      completedDeadlineIds: [],
      mySubmissions: [],
      pendingCount: demo.deadlines.filter((d) => d.status === "pending").length,
      authError: authError ?? null,
    };
  }

  const [{ semester, courses, publicDeadlines }, cookieStore] =
    await Promise.all([getCachedPublicBoardData(), cookies()]);

  const hasAuthCookie = hasSupabaseAuthCookie(cookieStore);

  let currentUser: UserProfile | null = null;
  let userCourses: UserCourseEnrollment[] = [];
  let completedDeadlineIds: string[] = [];
  let mySubmissions: MySubmission[] = [];
  let pendingCount = 0;

  if (hasAuthCookie) {
    const supabase = await createSupabaseServerClient();
    const { data: authData } = await supabase.auth.getUser();

    if (authData.user) {
      const [
        { data: profileData },
        { data: enrollmentData },
        { data: completionData },
        submissions,
        pendingRes,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .maybeSingle(),
        supabase
          .from("user_courses")
          .select("course_id, section_label")
          .eq("user_id", authData.user.id)
          .eq("semester_id", semester.id),
        supabase
          .from("user_deadline_completions")
          .select("deadline_id")
          .eq("user_id", authData.user.id),
        fetchMySubmissions(supabase, authData.user.id, semester.id),
        supabase
          .from("deadlines")
          .select("id", { count: "exact", head: true })
          .eq("semester_id", semester.id)
          .eq("status", "pending"),
      ]);
      currentUser = (profileData as UserProfile | null) ?? null;
      userCourses = (enrollmentData as UserCourseEnrollment[] | null) ?? [];
      completedDeadlineIds = (
        (completionData as Array<{ deadline_id: string }> | null) ?? []
      ).map((r) => r.deadline_id);
      mySubmissions = submissions;
      pendingCount = isModerator(currentUser) ? pendingRes.count ?? 0 : 0;
    }
  }

  return {
    mode: "supabase",
    semester,
    courses,
    publicDeadlines,
    currentUser,
    userCourses,
    completedDeadlineIds,
    mySubmissions,
    pendingCount,
    authError: authError ?? null,
  };
}

export interface AdminSnapshot {
  mode: "supabase" | "demo";
  semester: Semester;
  currentUser: UserProfile | null;
  courses: Course[];
  /** Posts waiting for review. */
  moderationDeadlines: ModerationDeadline[];
  profiles: UserProfile[];
  allowlist: AllowlistEntry[];
  /** Null until the database supports undoing a removal (migration 019). */
  removedMembers: RemovedMember[] | null;
}

export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  if (!isSupabaseConfigured()) {
    const demo = createInitialDemoState();
    return {
      mode: "demo",
      semester: demo.semester,
      currentUser: getActiveDemoUser(demo),
      courses: demo.courses,
      moderationDeadlines: projectModerationDeadlines(demo),
      profiles: demo.profiles,
      allowlist: demo.allowlist,
      removedMembers: [],
    };
  }

  const [cookieStore, { semester, courses, publicDeadlines }] = await Promise.all([
    cookies(),
    getCachedPublicBoardData(),
  ]);

  if (!hasSupabaseAuthCookie(cookieStore)) {
    return {
      mode: "supabase",
      semester,
      currentUser: null,
      courses: [],
      moderationDeadlines: [],
      profiles: [],
      allowlist: [],
      removedMembers: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();

  if (!authData.user) {
    return {
      mode: "supabase",
      semester,
      currentUser: null,
      courses: [],
      moderationDeadlines: [],
      profiles: [],
      allowlist: [],
      removedMembers: null,
    };
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", authData.user.id)
    .maybeSingle();

  const currentUser = (profileData as UserProfile | null) ?? null;
  if (!isModerator(currentUser)) {
    return {
      mode: "supabase",
      semester,
      currentUser,
      courses: [],
      moderationDeadlines: [],
      profiles: [],
      allowlist: [],
      removedMembers: null,
    };
  }

  const [
    { data: deadlinesData },
    { data: profilesData },
    { data: allowlistData },
    { data: removedData },
  ] = await Promise.all([
    supabase
      .from("deadlines")
      .select("*")
      .eq("semester_id", semester.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("*")
      .order("prestige_score", { ascending: false }),
    supabase
      .from("block_allowlist")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.rpc("list_removed_members"),
  ]);

  const profiles = (profilesData as UserProfile[] | null) ?? [];
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const rawDeadlines = (deadlinesData ?? []) as Array<
    ModerationDeadline & { created_by: string | null }
  >;

  const moderationDeadlines: ModerationDeadline[] = rawDeadlines.map((d) => {
    const author = d.created_by ? profileMap.get(d.created_by) : null;
    return {
      ...d,
      author_display_name:
        author?.display_name ??
        (d.created_by ? "Removed member" : "UPM Academic Calendar"),
      author_email: author?.email ?? "",
      author_prestige: author?.prestige_score ?? 0,
      author_is_trusted: isUserTrusted(author),
      possible_duplicates: findPossibleDuplicates(d, publicDeadlines),
    };
  });

  return {
    mode: "supabase",
    semester,
    currentUser,
    courses,
    moderationDeadlines,
    profiles,
    allowlist: (allowlistData as AllowlistEntry[] | null) ?? [],
    removedMembers: (removedData as RemovedMember[] | null) ?? null,
  };
}
