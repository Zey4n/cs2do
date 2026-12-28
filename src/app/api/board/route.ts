import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  fetchMySubmissions,
  getPublicBoardData,
  hasSupabaseAuthCookie,
} from "@/lib/data/server-queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { MySubmission } from "@/types/cs2do";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { mode: "demo" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const includePending =
    request.nextUrl.searchParams.get("includePending") === "1";
  const includeMine = request.nextUrl.searchParams.get("includeMine") === "1";

  try {
    const { semester, courses, publicDeadlines } = await getPublicBoardData({
      fresh,
    });

    let pendingCount: number | undefined;
    let mySubmissions: MySubmission[] | undefined;
    if (includePending || includeMine) {
      const cookieStore = await cookies();
      if (hasSupabaseAuthCookie(cookieStore)) {
        const supabase = await createSupabaseServerClient();
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user && includeMine) {
          mySubmissions = await fetchMySubmissions(
            supabase,
            authData.user.id,
            semester.id
          );
        }
        if (authData.user && includePending) {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", authData.user.id)
            .maybeSingle();

          if (
            profileData?.role === "admin" ||
            profileData?.role === "block_rep"
          ) {
            const pendingRes = await supabase
              .from("deadlines")
              .select("id", { count: "exact", head: true })
              .eq("semester_id", semester.id)
              .eq("status", "pending");
            pendingCount = pendingRes.count ?? 0;
          }
        }
      }
    }

    return NextResponse.json(
      {
        courses,
        publicDeadlines,
        ...(pendingCount !== undefined ? { pendingCount } : {}),
        ...(mySubmissions !== undefined ? { mySubmissions } : {}),
        syncedAt: new Date().toISOString(),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load board updates." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
