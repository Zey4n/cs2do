import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const GOOGLE_OAUTH_COOKIE_NAME = "cs2do_google_oauth";
export const GOOGLE_OAUTH_COOKIE_PATH = "/auth/google/callback";
export const GOOGLE_OAUTH_COOKIE_MAX_AGE_SECONDS = 600;
export const MOBILE_SESSION_TOKEN_TTL_MS = 60_000;

export type OAuthPlatform = "web" | "android";

export interface GoogleOAuthCookiePayload {
  state: string;
  nonce: string;
  next: string;
  platform: OAuthPlatform;
}

export interface MobileSessionHandoffPayload {
  accessToken: string;
  refreshToken: string;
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
      platform: candidate.platform === "android" ? "android" : "web",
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

function deriveMobileHandoffKey(secret: string): Buffer {
  return createHash("sha256")
    .update(`cs2do-android-handoff-v1:${secret}`)
    .digest();
}

export function sealMobileSessionToken(
  payload: MobileSessionHandoffPayload,
  secret: string,
  nowMs = Date.now()
): string {
  if (!secret || secret.trim().length === 0) {
    throw new Error("Missing handoff encryption secret.");
  }
  if (!payload.accessToken || !payload.refreshToken) {
    throw new Error("Missing session tokens for Android handoff.");
  }

  const key = deriveMobileHandoffKey(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const envelope = JSON.stringify({
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    next: sanitizeNextPath(payload.next),
    exp: nowMs + MOBILE_SESSION_TOKEN_TTL_MS,
  });

  const ciphertext = Buffer.concat([
    cipher.update(envelope, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function openMobileSessionToken(
  token: string | null | undefined,
  secret: string,
  nowMs = Date.now()
): MobileSessionHandoffPayload | null {
  if (!token || !secret || secret.trim().length === 0) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return null;
  }

  try {
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const ciphertext = Buffer.from(parts[2], "base64url");

    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
      return null;
    }

    const key = deriveMobileHandoffKey(secret);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);

    const raw = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const candidate = parsed as Record<string, unknown>;
    const accessToken = candidate.accessToken;
    const refreshToken = candidate.refreshToken;
    const next = candidate.next;
    const exp = candidate.exp;

    if (
      typeof accessToken !== "string" ||
      accessToken.length === 0 ||
      typeof refreshToken !== "string" ||
      refreshToken.length === 0 ||
      typeof exp !== "number" ||
      !Number.isFinite(exp) ||
      nowMs > exp ||
      exp > nowMs + MOBILE_SESSION_TOKEN_TTL_MS + 5_000
    ) {
      return null;
    }

    return {
      accessToken,
      refreshToken,
      next: sanitizeNextPath(typeof next === "string" ? next : undefined),
    };
  } catch {
    return null;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildAndroidAuthHandoffHtml(
  deepLinkUrl: string,
  heading = "Returning to CS2DO…"
): string {
  if (!deepLinkUrl.startsWith("cs2do://")) {
    throw new Error("Invalid Android handoff deep link scheme.");
  }

  const safeHref = escapeHtml(deepLinkUrl);
  const safeHeading = escapeHtml(heading);
  const jsUrl = JSON.stringify(deepLinkUrl).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>CS2DO</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F8F6F1;color:#171B1F;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center}
    .card{max-width:340px;width:100%}
    h1{font-size:19px;margin:0 0 8px;font-weight:700}
    p{font-size:14px;color:#5A626A;margin:0 0 22px;line-height:1.45}
    a{display:inline-block;background:#7B1113;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 26px;border-radius:6px}
  </style>
</head>
<body>
  <div class="card">
    <h1>${safeHeading}</h1>
    <p>Tap the button below if the app doesn&apos;t reopen automatically.</p>
    <a href="${safeHref}">Open CS2DO</a>
  </div>
  <script>window.location.replace(${jsUrl});</script>
</body>
</html>`;
}
