import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const GOOGLE_OAUTH_COOKIE_NAME = "cs2do_google_oauth";
export const GOOGLE_OAUTH_COOKIE_PATH = "/auth/google/callback";
export const GOOGLE_OAUTH_COOKIE_MAX_AGE_SECONDS = 600;

export interface GoogleOAuthCookiePayload {
  state: string;
  nonce: string;
  next: string;
}

export function getGoogleOAuthConfig(): {
  clientId: string;
  clientSecret: string;
  enabled: boolean;
} {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  return {
    clientId,
    clientSecret,
    enabled: Boolean(clientId && clientSecret),
  };
}

export function sanitizeNextPath(next: string | null | undefined): string {
  if (
    typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
  ) {
    return next;
  }
  return "/";
}

export function hashOidcNonce(rawNonce: string): string {
  return createHash("sha256").update(rawNonce).digest("hex");
}

export function generateOAuthRandomToken(): string {
  return randomBytes(24).toString("hex");
}

export function verifyOAuthState(
  receivedState: string | null | undefined,
  expectedState: string | null | undefined
): boolean {
  if (!receivedState || !expectedState) {
    return false;
  }
  const receivedBuf = Buffer.from(receivedState, "utf8");
  const expectedBuf = Buffer.from(expectedState, "utf8");
  if (receivedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(receivedBuf, expectedBuf);
}

export function buildGoogleAuthorizeUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  hashedNonce: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("nonce", params.hashedNonce);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export function parseGoogleOAuthCookie(
  raw: string | undefined
): GoogleOAuthCookiePayload | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const candidate = parsed as Record<string, unknown>;
    const state = candidate.state;
    const nonce = candidate.nonce;
    const next = candidate.next;

    if (
      typeof state !== "string" ||
      state.length < 16 ||
      typeof nonce !== "string" ||
      nonce.length < 16
    ) {
      return null;
    }

    return {
      state,
      nonce,
      next: sanitizeNextPath(typeof next === "string" ? next : undefined),
    };
  } catch {
    return null;
  }
}

export function extractGoogleGivenName(idToken: string): string | null {
  const parts = idToken.split(".");
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }
  try {
    const rawJson = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload: unknown = JSON.parse(rawJson);
    if (!payload || typeof payload !== "object") {
      return null;
    }
    const givenName = (payload as Record<string, unknown>).given_name;
    if (typeof givenName !== "string") {
      return null;
    }
    const normalized = givenName.trim().replace(/\s+/g, " ");
    if (normalized.length < 1 || normalized.length > 60) {
      return null;
    }
    return normalized;
  } catch {
    return null;
  }
}
