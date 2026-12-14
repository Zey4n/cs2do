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
  PublicDeadline,
  Semester,
  UserCourseEnrollment,
  UserProfile,
} from "@/types/cs2do";

const getCachedPublicBoardData = unstable_cache(
  async (): Promise<{
    semester: Semester;
    courses: Course[];
    publicDeadlines: PublicDeadline[];
  }> => {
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
        .eq("is_active", true)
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
  },
  ["cs2do-public-board"],
  { revalidate: 60, tags: ["board-data"] }
);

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
      pendingCount: demo.deadlines.filter((d) => d.status === "pending").length,
      authError: authError ?? null,
    };
  }

  const [{ semester, courses, publicDeadlines }, cookieStore] =
    await Promise.all([getCachedPublicBoardData(), cookies()]);

  const hasAuthCookie = cookieStore
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  let currentUser: UserProfile | null = null;
  let userCourses: UserCourseEnrollment[] = [];
  let pendingCount = 0;

  if (hasAuthCookie) {
    const supabase = await createSupabaseServerClient();
    const { data: authData } = await supabase.auth.getUser();

    if (authData.user) {
      const [{ data: profileData }, { data: enrollmentData }] =
        await Promise.all([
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
        ]);
      currentUser = (profileData as UserProfile | null) ?? null;
      userCourses = (enrollmentData as UserCourseEnrollment[] | null) ?? [];

      if (isModerator(currentUser)) {
        const { count } = await supabase
          .from("deadlines")
          .select("id", { count: "exact", head: true })
          .eq("semester_id", semester.id)
          .eq("status", "pending");
        pendingCount = count ?? 0;
      }
    }
  }

  return {
    mode: "supabase",
    semester,
    courses,
    publicDeadlines,
    currentUser,
    userCourses,
    pendingCount,
    authError: authError ?? null,
  };
}

export interface AdminSnapshot {
  mode: "supabase" | "demo";
  semester: Semester;
  currentUser: UserProfile | null;
  courses: Course[];
  moderationDeadlines: ModerationDeadline[];
  profiles: UserProfile[];
  allowlist: AllowlistEntry[];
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
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();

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

  if (!authData.user) {
    return {
      mode: "supabase",
      semester,
      currentUser: null,
      courses: [],
      moderationDeadlines: [],
      profiles: [],
      allowlist: [],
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
    };
  }

  const [
    { data: coursesData },
    { data: deadlinesData },
    { data: profilesData },
    { data: allowlistData },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select("*")
      .eq("semester_id", semester.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("deadlines")
      .select("*")
      .eq("semester_id", semester.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("*")
      .order("prestige_score", { ascending: false }),
    supabase
      .from("block_allowlist")
      .select("*")
      .order("created_at", { ascending: false }),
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
        (d.created_by ? "Unknown" : "UPM Academic Calendar"),
      author_email: author?.email ?? "",
      author_prestige: author?.prestige_score ?? 0,
      author_is_trusted: isUserTrusted(author),
    };
  });

  return {
    mode: "supabase",
    semester,
    currentUser,
    courses: (coursesData as Course[] | null) ?? [],
    moderationDeadlines,
    profiles,
    allowlist: (allowlistData as AllowlistEntry[] | null) ?? [],
  };
}
