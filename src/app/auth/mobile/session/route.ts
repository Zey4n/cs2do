import { NextResponse } from "next/server";
import {
  getGoogleOAuthConfig,
  openMobileSessionToken,
} from "@/lib/auth/google-oauth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function redirectNoStore(url: string): NextResponse {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const token = searchParams.get("t");

  const { clientSecret, enabled } = getGoogleOAuthConfig();
  if (!isSupabaseConfigured() || !enabled) {
    return redirectNoStore(`${origin}/?auth_error=oauth_failed`);
  }

  const payload = openMobileSessionToken(token, clientSecret);
  if (!payload) {
    return redirectNoStore(`${origin}/?auth_error=oauth_failed`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.setSession({
    access_token: payload.accessToken,
    refresh_token: payload.refreshToken,
  });

  if (error) {
    console.error("Mobile session handoff failed", error.message);
    return redirectNoStore(`${origin}/?auth_error=oauth_failed`);
  }

  return redirectNoStore(`${origin}${payload.next}`);
}
