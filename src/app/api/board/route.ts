import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  getPublicBoardData,
  hasSupabaseAuthCookie,
} from "@/lib/data/server-queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  try {
    const { semester, courses, publicDeadlines } = await getPublicBoardData({
      fresh,
    });

    let pendingCount: number | undefined;
    if (includePending) {
      const cookieStore = await cookies();
      if (hasSupabaseAuthCookie(cookieStore)) {
        const supabase = await createSupabaseServerClient();
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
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
