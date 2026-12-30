import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  GOOGLE_OAUTH_COOKIE_MAX_AGE_SECONDS,
  GOOGLE_OAUTH_COOKIE_NAME,
  GOOGLE_OAUTH_COOKIE_PATH,
  buildGoogleAuthorizeUrl,
  generateOAuthRandomToken,
  getGoogleOAuthConfig,
  hashOidcNonce,
  sanitizeNextPath,
} from "@/lib/auth/google-oauth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const safeNext = sanitizeNextPath(searchParams.get("next"));
  const platform =
    searchParams.get("platform") === "android" ? "android" : "web";

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/`);
  }

  const { clientId, enabled } = getGoogleOAuthConfig();

  if (enabled) {
    const state = generateOAuthRandomToken();
    const rawNonce = generateOAuthRandomToken();
    const hashedNonce = hashOidcNonce(rawNonce);
    const redirectUri = `${origin}/auth/google/callback`;
    const authUrl = buildGoogleAuthorizeUrl({
      clientId,
      redirectUri,
      state,
      hashedNonce,
    });

    const cookieStore = await cookies();
    cookieStore.set(
      GOOGLE_OAUTH_COOKIE_NAME,
      JSON.stringify({ state, nonce: rawNonce, next: safeNext, platform }),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: origin.startsWith("https://"),
        path: GOOGLE_OAUTH_COOKIE_PATH,
        maxAge: GOOGLE_OAUTH_COOKIE_MAX_AGE_SECONDS,
      }
    );

    return NextResponse.redirect(authUrl);
  }

  // Fallback to Supabase's built-in Google OAuth redirect when direct env vars are absent.
  const supabase = await createSupabaseServerClient();
  const callbackUrl =
    safeNext === "/"
      ? `${origin}/auth/callback`
      : `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl,
    },
  });

  if (error || !data.url) {
    return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
  }

  return NextResponse.redirect(data.url);
}
