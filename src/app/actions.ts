"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UPM_CURRICULUM_PRESETS } from "@/lib/constants/curriculum";
import { ALLOWED_EMAIL_DOMAIN, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CreateDeadlineInput } from "@/types/cs2do";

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
      .url("Enter a valid URL.")
      .or(z.literal(""))
      .nullable()
      .optional(),
    is_anonymous: z.boolean(),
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

  const { data, error } = await supabase
    .from("deadlines")
    .insert({
      ...parsed.data,
      reference_url: parsed.data.reference_url || null,
      created_by: authData.user.id,
    })
    .select("status")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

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

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("deadlines")
    .update({
      ...parsed.data,
      reference_url: parsed.data.reference_url || null,
    })
    .eq("id", deadlineId);

  if (error) return { ok: false, error: error.message };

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
  const { error } = await supabase
    .from("deadlines")
    .delete()
    .eq("id", deadlineId);

  if (error) return { ok: false, error: error.message };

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

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("review_deadline", {
    p_deadline_id: deadlineId,
    p_decision: decision,
    p_reason: reason ?? null,
  });

  if (error) return { ok: false, error: error.message };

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
  };

  const { error } = parsed.data.id
    ? await supabase.from("courses").update(payload).eq("id", parsed.data.id)
    : await supabase.from("courses").insert(payload);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteCourseAction(courseId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("courses").delete().eq("id", courseId);
  if (error) return { ok: false, error: error.message };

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

  const valid: string[] = [];
  const skipped: string[] = [];

  for (const email of tokens) {
    if (!email.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`) || !email.includes("@")) {
      skipped.push(email);
    } else {
      valid.push(email);
    }
  }

  if (valid.length === 0) {
    return {
      ok: false,
      error: `No valid @${ALLOWED_EMAIL_DOMAIN} emails found.`,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData } = await supabase.auth.getUser();
  const rows = valid.map((email) => ({
    email,
    default_track: defaultTrack,
    default_role: defaultRole,
    added_by: authData.user?.id ?? null,
  }));

  const { error } = await supabase
    .from("block_allowlist")
    .upsert(rows, { onConflict: "email" });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  return { ok: true, data: { addedCount: valid.length, skipped } };
}

export async function toggleManualTrustAction(
  profileId: string,
  nextValue: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured in Demo Mode." };
  }
  const supabase = await createSupabaseServerClient();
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
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", profileId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}
