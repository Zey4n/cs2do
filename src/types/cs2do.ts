export type Track = "statcomp" | "hi" | "both";
export type GcTrackScope = "all" | "statcomp" | "hi";
export type TrackTab = "my" | GcTrackScope;
export type ViewMode = "list" | "calendar";
export type BoardScale = "sm" | "md" | "lg";
export type BoardLayout = "default" | "compact";
export type ThemeId =
  | "classic"
  | "midnight"
  | "cosmos"
  | "harbor"
  | "sakura"
  | "matcha";

export type UserRole = "student" | "block_rep" | "admin";

export type DeadlineCategory =
  | "task"
  | "exam"
  | "activity"
  | "academic"
  | "holiday"
  | "suspension";

export type CategoryFilter = DeadlineCategory | "all" | "exams_deadlines";

export type DatePrecision = "exact" | "range" | "approximate" | "tba";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export type ColorToken =
  | "maroon"
  | "slate"
  | "amber"
  | "indigo"
  | "teal"
  | "emerald"
  | "cyan"
  | "violet"
  | "blue"
  | "orange"
  | "rose";

export interface Semester {
  id: string;
  name: string;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

export interface Course {
  id: string;
  semester_id: string;
  code: string;
  nickname: string | null;
  title: string;
  track: Track;
  color_token: ColorToken;
  sort_order: number;
  is_active: boolean;
}

export type DeadlineUpdateEntry = {
  updated_at: string;
  updated_by_name: string;
  summary?: string | null;
};

export interface Deadline {
  id: string;
  semester_id: string;
  course_id: string | null;
  title: string;
  group_label: string | null;
  section_label: string | null;
  description: string | null;
  category: DeadlineCategory;
  track: Track;
  date_precision: DatePrecision;
  start_at: string | null;
  end_at: string | null;
  is_all_day: boolean;
  custom_date_text: string | null;
  reference_url: string | null;
  is_anonymous: boolean;
  last_edit_anonymous?: boolean;
  status: SubmissionStatus;
  rejection_reason: string | null;
  created_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  update_history?: DeadlineUpdateEntry[];
}

export interface PublicDeadline {
  id: string;
  semester_id: string;
  course_id: string | null;
  title: string;
  group_label: string | null;
  section_label: string | null;
  description: string | null;
  category: DeadlineCategory;
  track: Track;
  date_precision: DatePrecision;
  start_at: string | null;
  end_at: string | null;
  is_all_day: boolean;
  custom_date_text: string | null;
  reference_url: string | null;
  is_anonymous: boolean;
  created_at: string;
  updated_at: string;
  update_history?: DeadlineUpdateEntry[];
  author_display_name: string;
  author_avatar_url: string | null;
}

/** One of the signed-in student's own posts that is not on the board. */
export interface MySubmission extends PublicDeadline {
  status: Exclude<SubmissionStatus, "approved">;
  rejection_reason: string | null;
  reviewed_at: string | null;
}

/** An approved post that may be the same requirement as a pending one. */
export type PossibleDuplicate = Pick<
  PublicDeadline,
  | "id"
  | "title"
  | "section_label"
  | "date_precision"
  | "start_at"
  | "end_at"
  | "is_all_day"
  | "custom_date_text"
>;

export interface ModerationDeadline extends Deadline {
  possible_duplicates: PossibleDuplicate[];
  author_display_name: string;
  author_email: string;
  author_prestige: number;
  author_is_trusted: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  first_name: string | null;
  avatar_url: string | null;
  track: Track;
  theme?: ThemeId;
  list_scale?: BoardScale;
  calendar_scale?: BoardScale;
  board_layout?: BoardLayout | null;
  role: UserRole;
  prestige_score: number;
  manual_trusted: boolean;
  onboarding_semester_id: string | null;
  notifications_seen_at?: string | null;
  created_at: string;
}

export interface UserCourseEnrollment {
  course_id: string;
  section_label: string | null;
}

export interface SaveOnboardingInput {
  semester_id: string;
  first_name: string;
  track: Exclude<Track, "both">;
  theme?: ThemeId;
  /** Left out when the student did not change it. */
  board_layout?: BoardLayout;
  enrollments: UserCourseEnrollment[];
}

export interface AllowlistEntry {
  email: string;
  default_track: Track;
  default_role: UserRole;
  created_at: string;
}

/** A recently removed member who can still be added back with their data. */
export interface RemovedMember {
  email: string;
  display_name: string | null;
  role: UserRole;
  removed_at: string;
}

export interface CreateDeadlineInput {
  semester_id: string;
  course_id: string | null;
  title: string;
  group_label?: string | null;
  section_label?: string | null;
  description?: string | null;
  category: DeadlineCategory;
  track: Track;
  date_precision: DatePrecision;
  start_at?: string | null;
  end_at?: string | null;
  is_all_day: boolean;
  custom_date_text?: string | null;
  reference_url?: string | null;
  is_anonymous: boolean;
  edit_anonymously?: boolean;
}

export type GcTimeframe = "all_upcoming" | "next_7_days" | "next_14_days" | "this_month";

export interface GcFormatOptions {
  style: "steph" | "plain";
  trackScope: GcTrackScope;
  includeHolidays: boolean;
  includeUpmCalendar?: boolean;
  greeting: string;
  signOff: string;
  annotateTracksInCombined: boolean;
  referenceDate?: Date;
  siteUrl?: string;
  generatedAt?: Date;
}

export interface DataStoreSnapshot {
  mode: "supabase" | "demo";
  semester: Semester;
  courses: Course[];
  publicDeadlines: PublicDeadline[];
  currentUser: UserProfile | null;
  userCourses: UserCourseEnrollment[];
  completedDeadlineIds?: string[];
  mySubmissions?: MySubmission[];
  pendingCount: number;
  authError?: string | null;
}
