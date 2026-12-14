import { NextResponse } from "next/server";
import {
  isAllowedSchoolEmail,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (!isSupabaseConfigured() || !code) {
    return NextResponse.redirect(`${origin}/`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
  }

  const email = (data.user.email ?? "").trim().toLowerCase();
  if (!isAllowedSchoolEmail(email)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/?auth_error=domain_not_allowed`);
  }

  const { data: allowRow } = await supabase
    .from("block_allowlist")
    .select("email")
    .eq("email", email)
    .maybeSingle();

  if (!allowRow) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/?auth_error=not_allowlisted`);
  }

  const safeNext = next.startsWith("/") ? next : "/";
  return NextResponse.redirect(`${origin}${safeNext}`);
}
