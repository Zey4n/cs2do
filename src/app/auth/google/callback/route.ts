import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  GOOGLE_OAUTH_COOKIE_NAME,
  GOOGLE_OAUTH_COOKIE_PATH,
  buildAndroidAuthHandoffHtml,
  extractGoogleGivenName,
  getGoogleOAuthConfig,
  parseGoogleOAuthCookie,
  sealMobileSessionToken,
  verifyOAuthState,
} from "@/lib/auth/google-oauth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabasePublicClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";

interface GoogleTokenResponse {
  id_token?: unknown;
}

function androidHandoffResponse(
  deepLinkUrl: string,
  heading?: string
): NextResponse {
  return new NextResponse(buildAndroidAuthHandoffHtml(deepLinkUrl, heading), {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(GOOGLE_OAUTH_COOKIE_NAME)?.value;
  const stored = parseGoogleOAuthCookie(rawCookie);
  const isAndroid = stored?.platform === "android";

  const clearOAuthCookie = () => {
    cookieStore.set(GOOGLE_OAUTH_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: GOOGLE_OAUTH_COOKIE_PATH,
      maxAge: 0,
    });
  };

  const respondAuthRedirect = (
    authError?: "oauth_failed" | "not_allowlisted",
    cancelled = false
  ) => {
    if (isAndroid) {
      if (cancelled) {
        return androidHandoffResponse(
          "cs2do://auth/callback?cancelled=1",
          "Sign-in cancelled — returning to CS2DO…"
        );
      }
      if (authError) {
        return androidHandoffResponse(
          `cs2do://auth/callback?auth_error=${encodeURIComponent(authError)}`,
          "Returning to CS2DO…"
        );
      }
      return androidHandoffResponse("cs2do://auth/callback");
    }

    if (authError) {
      return NextResponse.redirect(`${origin}/?auth_error=${authError}`);
    }
    return NextResponse.redirect(`${origin}/`);
  };

  const oauthError = searchParams.get("error");
  if (oauthError === "access_denied") {
    clearOAuthCookie();
    return respondAuthRedirect(undefined, true);
  }
  if (oauthError) {
    clearOAuthCookie();
    return respondAuthRedirect("oauth_failed");
  }

  const { clientId, clientSecret, enabled } = getGoogleOAuthConfig();
  if (!isSupabaseConfigured() || !enabled) {
    clearOAuthCookie();
    return respondAuthRedirect("oauth_failed");
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");

  clearOAuthCookie();

  if (!code || !stored || !verifyOAuthState(state, stored.state)) {
    return respondAuthRedirect("oauth_failed");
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
      return respondAuthRedirect("oauth_failed");
    }

    const tokenJson = (await tokenRes.json()) as GoogleTokenResponse;
    if (
      typeof tokenJson.id_token !== "string" ||
      tokenJson.id_token.length === 0
    ) {
      console.error("Google token response missing id_token");
      return respondAuthRedirect("oauth_failed");
    }
    idToken = tokenJson.id_token;
  } catch {
    console.error("Google token exchange network failure");
    return respondAuthRedirect("oauth_failed");
  }

  const supabase = isAndroid
    ? createSupabasePublicClient()
    : await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: idToken,
    nonce: stored.nonce,
  });

  if (error || !data.user) {
    console.error("Supabase signInWithIdToken failed", error?.message);
    return respondAuthRedirect("oauth_failed");
  }

  const email = (data.user.email ?? "").trim().toLowerCase();
  const { data: allowRow } = await supabase
    .from("block_allowlist")
    .select("email")
    .eq("email", email)
    .maybeSingle();

  if (!allowRow) {
    await supabase.auth.signOut();
    return respondAuthRedirect("not_allowlisted");
  }

  const givenName = extractGoogleGivenName(idToken);
  if (givenName) {
    await supabase
      .from("profiles")
      .update({ first_name: givenName })
      .eq("id", data.user.id)
      .is("onboarding_semester_id", null);
  }

  if (isAndroid) {
    if (!data.session?.access_token || !data.session?.refresh_token) {
      console.error("Supabase signInWithIdToken missing session tokens");
      return respondAuthRedirect("oauth_failed");
    }

    const sealedToken = sealMobileSessionToken(
      {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        next: stored.next,
      },
      clientSecret
    );

    return androidHandoffResponse(
      `cs2do://auth/callback?t=${encodeURIComponent(sealedToken)}`,
      "Signed in — returning to CS2DO…"
    );
  }

  return NextResponse.redirect(`${origin}${stored.next}`);
}
