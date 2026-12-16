import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  GOOGLE_OAUTH_COOKIE_NAME,
  GOOGLE_OAUTH_COOKIE_PATH,
  extractGoogleGivenName,
  getGoogleOAuthConfig,
  parseGoogleOAuthCookie,
  verifyOAuthState,
} from "@/lib/auth/google-oauth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface GoogleTokenResponse {
  id_token?: unknown;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(GOOGLE_OAUTH_COOKIE_NAME)?.value;

  const clearOAuthCookie = () => {
    cookieStore.set(GOOGLE_OAUTH_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: GOOGLE_OAUTH_COOKIE_PATH,
      maxAge: 0,
    });
  };

  const oauthError = searchParams.get("error");
  if (oauthError === "access_denied") {
    clearOAuthCookie();
    return NextResponse.redirect(`${origin}/`);
  }
  if (oauthError) {
    clearOAuthCookie();
    return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
  }

  const { clientId, clientSecret, enabled } = getGoogleOAuthConfig();
  if (!isSupabaseConfigured() || !enabled) {
    clearOAuthCookie();
    return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const stored = parseGoogleOAuthCookie(rawCookie);

  clearOAuthCookie();

  if (!code || !stored || !verifyOAuthState(state, stored.state)) {
    return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
  }

  let idToken = "";
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      cache: "no-store",
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      console.error("Google token exchange failed", tokenRes.status);
      return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
    }

    const tokenJson = (await tokenRes.json()) as GoogleTokenResponse;
    if (typeof tokenJson.id_token !== "string" || tokenJson.id_token.length === 0) {
      console.error("Google token response missing id_token");
      return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
    }
    idToken = tokenJson.id_token;
  } catch {
    console.error("Google token exchange network failure");
    return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: idToken,
    nonce: stored.nonce,
  });

  if (error || !data.user) {
    console.error("Supabase signInWithIdToken failed", error?.message);
    return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
  }

  const email = (data.user.email ?? "").trim().toLowerCase();
  const { data: allowRow } = await supabase
    .from("block_allowlist")
    .select("email")
    .eq("email", email)
    .maybeSingle();

  if (!allowRow) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/?auth_error=not_allowlisted`);
  }

  const givenName = extractGoogleGivenName(idToken);
  if (givenName) {
    await supabase
      .from("profiles")
      .update({ first_name: givenName })
      .eq("id", data.user.id)
      .is("onboarding_semester_id", null);
  }

  return NextResponse.redirect(`${origin}${stored.next}`);
}
