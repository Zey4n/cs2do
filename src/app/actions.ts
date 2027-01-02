"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { UPM_CURRICULUM_PRESETS } from "@/lib/constants/curriculum";
import { CS2DO_THEME_IDS, DEFAULT_THEME_ID } from "@/lib/constants/themes";
import { MAX_REJECTION_REASON_LENGTH } from "@/lib/submissions";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  BoardScale,
  CreateDeadlineInput,
  SaveOnboardingInput,
  ThemeId,
} from "@/types/cs2do";

const deadlineSchema = z
  .object({
    semester_id: z.string().uuid(),
    course_id: z.string().nullable(),
    title: z.string().trim().min(2, "Title is required.").max(140),
    group_label: z.string().trim().max(100).nullable().optional(),
    section_label: z.string().trim().max(40).nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    category: z.enum([
      "task",
      "exam",
      "activity",
      "academic",
      "holiday",
      "suspension",
    ]),
    track: z.enum(["statcomp", "hi", "both"]),
    date_precision: z.enum(["exact", "range", "approximate", "tba"]),
    start_at: z.string().nullable().optional(),
    end_at: z.string().nullable().optional(),
    is_all_day: z.boolean(),
    custom_date_text: z.string().trim().max(120).nullable().optional(),
    reference_url: z
      .string()
      .trim()
      .refine(
        (val) => {
          if (!val) return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === "http:" || parsed.protocol === "https:";
          } catch {
            return false;
          }
        },
        "Reference URL must start with http:// or https://."
      )
      .nullable()
      .optional(),
    is_anonymous: z.boolean(),
    edit_anonymously: z.boolean().optional(),
  })
  .refine(
    (v) => v.date_precision === "tba" || Boolean(v.start_at),
    "Start date is required unless Date TBA is selected."
  );

const courseSchema = z.object({
  id: z.string().optional(),
  semester_id: z.string().uuid(),
  code: z.string().trim().min(2).max(24),
  nickname: z.string().trim().max(24).nullable().optional(),
  title: z.string().trim().min(2).max(120),
  track: z.enum(["statcomp", "hi", "both"]),
  color_token: z.enum([
    "maroon",
    "slate",
    "amber",
    "indigo",
    "teal",
    "emerald",
    "cyan",
    "violet",
    "blue",
    "orange",
    "rose",
  ]),
});

// Row-level security skips rows the user may no longer change without raising
// an error, so an empty result means nothing was saved.
const NOT_CHANGED_ERROR =
  "This post was already reviewed or removed, so it can't be changed. Refresh to see the latest.";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export async function createDeadlineAction(
  input: CreateDeadlineInput
): Promise<ActionResult<{ status: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const parsed = deadlineSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid deadline payload.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in with your UP email to post." };
  }

  const { edit_anonymously: _unusedEditAnon, ...insertFields } = parsed.data;
  void _unusedEditAnon;

  const { data, error } = await supabase
    .from("deadlines")
    .insert({
      ...insertFields,
      reference_url: insertFields.reference_url || null,
      created_by: authData.user.id,
    })
    .select("status")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, data: { status: data.status } };
}

export async function updateDeadlineAction(
  deadlineId: string,
  input: CreateDeadlineInput
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const parsed = deadlineSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid deadline payload.",
    };
  }

  const {
    is_anonymous: _ignoredAnonymous,
    edit_anonymously,
    ...editableFields
  } = parsed.data;
  void _ignoredAnonymous;

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  // Editing your own anonymous post must not reveal your name in its history.
  const { data: target } = await supabase
    .from("deadlines")
    .select("created_by, is_anonymous")
    .eq("id", deadlineId)
    .maybeSingle();
  const isHiddenAuthor =
    target?.is_anonymous === true && target.created_by === authData.user.id;

  const { data: updated, error } = await supabase
    .from("deadlines")
    .update({
      ...editableFields,
      reference_url: editableFields.reference_url || null,
      last_edit_anonymous: isHiddenAuthor || Boolean(edit_anonymously),
    })
    .eq("id", deadlineId)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (updated.length === 0) return { ok: false, error: NOT_CHANGED_ERROR };

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteDeadlineAction(
  deadlineId: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: deleted, error } = await supabase
    .from("deadlines")
    .delete()
    .eq("id", deadlineId)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (deleted.length === 0) return { ok: false, error: NOT_CHANGED_ERROR };

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function reviewDeadlineAction(
  deadlineId: string,
  decision: "approved" | "rejected",
  reason?: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const cleanedReason = reason?.trim() ?? "";
  if (decision === "rejected" && !cleanedReason) {
    return { ok: false, error: "Add a short reason for the student." };
  }
  if (cleanedReason.length > MAX_REJECTION_REASON_LENGTH) {
    return {
      ok: false,
      error: `Keep the reason under ${MAX_REJECTION_REASON_LENGTH} characters.`,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("review_deadline", {
    p_deadline_id: deadlineId,
    p_decision: decision,
    p_reason: cleanedReason || undefined,
  });

  if (error) return { ok: false, error: error.message };

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function upsertCourseAction(
  input: z.infer<typeof courseSchema>
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid course fields.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = {
    semester_id: parsed.data.semester_id,
    code: parsed.data.code,
    nickname: parsed.data.nickname || null,
    title: parsed.data.title,
    track: parsed.data.track,
    color_token: parsed.data.color_token,
    is_active: true,
  };

  const { error } = parsed.data.id
    ? await supabase.from("courses").update(payload).eq("id", parsed.data.id)
    : await supabase
        .from("courses")
        .upsert(payload, { onConflict: "semester_id,code" });

  if (error) return { ok: false, error: error.message };

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteCourseAction(courseId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("courses")
    .update({ is_active: false })
    .eq("id", courseId);
  if (error) return { ok: false, error: error.message };

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function loadCurriculumPresetAction(
  semesterId: string,
  presetId: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }
  const preset = UPM_CURRICULUM_PRESETS.find((p) => p.id === presetId);
  if (!preset) return { ok: false, error: "Preset not found." };

  const supabase = await createSupabaseServerClient();
  const rows = preset.courses.map((c, idx) => ({
    semester_id: semesterId,
    code: c.code,
    nickname: c.nickname,
    title: c.title,
    track: c.track,
    color_token: c.color_token,
    sort_order: idx + 1,
    is_active: true,
  }));

  const { error } = await supabase
    .from("courses")
    .upsert(rows, { onConflict: "semester_id,code" });
  if (error) return { ok: false, error: error.message };

  const presetCodes = new Set(preset.courses.map((c) => c.code));
  const { data: existingCourses, error: fetchError } = await supabase
    .from("courses")
    .select("id, code")
    .eq("semester_id", semesterId);
  if (fetchError) return { ok: false, error: fetchError.message };

  const staleIds = (existingCourses ?? [])
    .filter((c) => !presetCodes.has(c.code))
    .map((c) => c.id);

  if (staleIds.length > 0) {
    const { error: archiveError } = await supabase
      .from("courses")
      .update({ is_active: false })
      .in("id", staleIds);
    if (archiveError) return { ok: false, error: archiveError.message };
  }

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function importAllowlistAction(
  rawEmails: string,
  defaultTrack: "statcomp" | "hi" | "both",
  defaultRole: "student" | "block_rep" | "admin"
): Promise<ActionResult<{ addedCount: number; skipped: string[] }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const tokens = Array.from(
    new Set(
      rawEmails
        .split(/[\s,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    )
  );

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const valid: string[] = [];
  const skipped: string[] = [];

  for (const email of tokens) {
    if (!emailRegex.test(email)) {
      skipped.push(email);
    } else {
      valid.push(email);
    }
  }

  if (valid.length === 0) {
    return {
      ok: false,
      error: "No valid email addresses found.",
    };
  }

  if (defaultRole === "admin") {
    return {
      ok: false,
      error: "Admin role can only be granted directly in Supabase.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  const { data: actorProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  const effectiveRole: "student" | "block_rep" =
    actorProfile?.role === "admin" && defaultRole === "block_rep"
      ? "block_rep"
      : "student";

  const rows = valid.map((email) => ({
    email,
    default_track: defaultTrack,
    default_role: effectiveRole,
    added_by: authData.user?.id ?? null,
  }));

  const { error } = await supabase
    .from("block_allowlist")
    .upsert(rows, { onConflict: "email" });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  return { ok: true, data: { addedCount: valid.length, skipped } };
}

export async function removeAllowlistAction(
  email: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return { ok: false, error: "Email is required." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  const currentEmail = (authData.user.email ?? "").trim().toLowerCase();
  if (normalized === currentEmail) {
    return {
      ok: false,
      error: "You cannot remove your own allowlist entry.",
    };
  }

  const [{ data: targetEntry }, { data: targetProfile }] = await Promise.all([
    supabase
      .from("block_allowlist")
      .select("default_role")
      .eq("email", normalized)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("role")
      .eq("email", normalized)
      .maybeSingle(),
  ]);

  if (
    targetEntry?.default_role === "admin" ||
    targetProfile?.role === "admin"
  ) {
    return {
      ok: false,
      error: "Admin accounts are locked and cannot be removed.",
    };
  }

  const { error } = await supabase
    .from("block_allowlist")
    .delete()
    .eq("email", normalized);

  if (error) return { ok: false, error: error.message };

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

async function changeRemovedMember(
  rpcName: "restore_removed_member" | "forget_removed_member",
  email: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc(rpcName, {
    p_email: email.trim().toLowerCase(),
  });
  if (error) return { ok: false, error: error.message };

  revalidateTag("board-data");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

/** Adds a removed member back together with everything they had. */
export async function restoreRemovedMemberAction(
  email: string
): Promise<ActionResult> {
  return changeRemovedMember("restore_removed_member", email);
}

/** Permanently deletes the saved copy of a removed member. */
export async function forgetRemovedMemberAction(
  email: string
): Promise<ActionResult> {
  return changeRemovedMember("forget_removed_member", email);
}

export async function toggleManualTrustAction(
  profileId: string,
  nextValue: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }
  const supabase = await createSupabaseServerClient();
  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", profileId)
    .maybeSingle();

  if (targetProfile?.role === "admin" || targetProfile?.role === "block_rep") {
    return {
      ok: false,
      error: "Admin and Moderator accounts are automatically trusted.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ manual_trusted: nextValue })
    .eq("id", profileId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateUserRoleAction(
  profileId: string,
  role: "student" | "block_rep" | "admin"
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }
  if (role === "admin") {
    return {
      ok: false,
      error: "Admin role can only be granted directly in Supabase.",
    };
  }
  const supabase = await createSupabaseServerClient();
  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", profileId)
    .maybeSingle();

  if (targetProfile?.role === "admin") {
    return {
      ok: false,
      error: "Admin accounts are locked and cannot be demoted.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", profileId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

const onboardingSchema = z.object({
  semester_id: z.string().uuid(),
  first_name: z.string().trim().min(1, "Enter your first name or nickname.").max(60),
  track: z.enum(["statcomp", "hi"]),
  theme: z.enum(CS2DO_THEME_IDS).optional().default(DEFAULT_THEME_ID),
  board_layout: z.enum(["default", "compact"]).optional(),
  enrollments: z
    .array(
      z.object({
        course_id: z.string().uuid(),
        section_label: z.string().trim().max(40).nullable(),
      })
    )
    .min(1, "Select at least one subject."),
});

export async function saveOnboardingAction(
  input: SaveOnboardingInput
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid onboarding details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      first_name: parsed.data.first_name,
      track: parsed.data.track,
      theme: parsed.data.theme,
      ...(parsed.data.board_layout && {
        board_layout: parsed.data.board_layout,
      }),
      onboarding_semester_id: parsed.data.semester_id,
    })
    .eq("id", authData.user.id);

  if (profileError) {
    return { ok: false, error: profileError.message };
  }

  const { error: deleteError } = await supabase
    .from("user_courses")
    .delete()
    .eq("user_id", authData.user.id)
    .eq("semester_id", parsed.data.semester_id);

  if (deleteError) {
    return { ok: false, error: deleteError.message };
  }

  const rows = parsed.data.enrollments.map((e) => ({
    user_id: authData.user.id,
    semester_id: parsed.data.semester_id,
    course_id: e.course_id,
    section_label: e.section_label?.trim() || null,
  }));

  const { error: insertError } = await supabase
    .from("user_courses")
    .insert(rows);

  if (insertError) {
    return { ok: false, error: insertError.message };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function toggleDeadlineCompletionAction(
  deadlineId: string,
  completed: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const parsedId = z.string().uuid("Invalid deadline ID.").safeParse(deadlineId);
  if (!parsedId.success) {
    return {
      ok: false,
      error: parsedId.error.issues[0]?.message ?? "Invalid deadline ID.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  if (completed) {
    const { error } = await supabase
      .from("user_deadline_completions")
      .upsert(
        { user_id: authData.user.id, deadline_id: parsedId.data },
        { onConflict: "user_id,deadline_id" }
      );
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from("user_deadline_completions")
      .delete()
      .eq("user_id", authData.user.id)
      .eq("deadline_id", parsedId.data);
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath("/");
  return { ok: true };
}

const themePreferenceSchema = z.enum(CS2DO_THEME_IDS);

export async function updateUserThemeAction(
  theme: ThemeId
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const parsed = themePreferenceSchema.safeParse(theme);
  if (!parsed.success) {
    return { ok: false, error: "Invalid theme selection." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ theme: parsed.data })
    .eq("id", authData.user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

const boardScaleEnum = z.enum(["sm", "md", "lg"]);
const boardScalePreferenceSchema = z
  .object({
    list_scale: boardScaleEnum.optional(),
    calendar_scale: boardScaleEnum.optional(),
  })
  .refine(
    (v) => v.list_scale !== undefined || v.calendar_scale !== undefined,
    { message: "At least one scale preference is required." }
  );

export async function updateUserBoardScaleAction(input: {
  list_scale?: BoardScale;
  calendar_scale?: BoardScale;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const parsed = boardScalePreferenceSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid scale selection." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  const patch: { list_scale?: BoardScale; calendar_scale?: BoardScale } = {};
  if (parsed.data.list_scale !== undefined) {
    patch.list_scale = parsed.data.list_scale;
  }
  if (parsed.data.calendar_scale !== undefined) {
    patch.calendar_scale = parsed.data.calendar_scale;
  }

  const { error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", authData.user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function markNotificationsSeenAction(
  seenAtIso?: string
): Promise<ActionResult<{ notifications_seen_at: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { ok: false, error: "Sign in required." };
  }

  const nowMs = Date.now();
  let effectiveMs = nowMs;
  if (seenAtIso) {
    const parsedMs = Date.parse(seenAtIso);
    if (Number.isFinite(parsedMs)) {
      effectiveMs = Math.min(Math.max(parsedMs, nowMs), nowMs + 60_000);
    }
  }
  const effectiveIso = new Date(effectiveMs).toISOString();

  const { error } = await supabase
    .from("profiles")
    .update({ notifications_seen_at: effectiveIso })
    .eq("id", authData.user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  return { ok: true, data: { notifications_seen_at: effectiveIso } };
}
