import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildGoogleAuthorizeUrl,
  extractGoogleGivenName,
  hashOidcNonce,
  parseGoogleOAuthCookie,
  sanitizeNextPath,
  verifyOAuthState,
} from "@/lib/auth/google-oauth";

describe("sanitizeNextPath", () => {
  it("allows valid relative app paths and rejects open redirects", () => {
    expect(sanitizeNextPath("/")).toBe("/");
    expect(sanitizeNextPath("/admin")).toBe("/admin");
    expect(sanitizeNextPath("/admin?tab=pending")).toBe("/admin?tab=pending");

    expect(sanitizeNextPath("//evil.com")).toBe("/");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/");
    expect(sanitizeNextPath("https://evil.com")).toBe("/");
    expect(sanitizeNextPath(null)).toBe("/");
    expect(sanitizeNextPath(undefined)).toBe("/");
  });
});

describe("hashOidcNonce", () => {
  it("produces deterministic lowercase 64-char SHA-256 hex digests", () => {
    const raw = "sample-raw-nonce-1234";
    const expected = createHash("sha256").update(raw).digest("hex");
    const digest = hashOidcNonce(raw);

    expect(digest).toBe(expected);
    expect(digest).toHaveLength(64);
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("buildGoogleAuthorizeUrl", () => {
  it("constructs the expected Google OAuth 2.0 authorization URL", () => {
    const rawUrl = buildGoogleAuthorizeUrl({
      clientId: "client-123.apps.googleusercontent.com",
      redirectUri: "https://cs2do.vercel.app/auth/google/callback",
      state: "state-token-0123456789abcdef",
      hashedNonce: "hashed-nonce-0123456789abcdef",
    });

    const parsed = new URL(rawUrl);
    expect(parsed.origin).toBe("https://accounts.google.com");
    expect(parsed.pathname).toBe("/o/oauth2/v2/auth");
    expect(parsed.searchParams.get("client_id")).toBe(
      "client-123.apps.googleusercontent.com"
    );
    expect(parsed.searchParams.get("redirect_uri")).toBe(
      "https://cs2do.vercel.app/auth/google/callback"
    );
    expect(parsed.searchParams.get("response_type")).toBe("code");
    expect(parsed.searchParams.get("scope")).toBe("openid email profile");
    expect(parsed.searchParams.get("state")).toBe(
      "state-token-0123456789abcdef"
    );
    expect(parsed.searchParams.get("nonce")).toBe(
      "hashed-nonce-0123456789abcdef"
    );
    expect(parsed.searchParams.get("prompt")).toBe("select_account");
  });
});

describe("verifyOAuthState", () => {
  it("accepts identical states and rejects mismatches or missing values", () => {
    expect(verifyOAuthState("abcdef1234567890", "abcdef1234567890")).toBe(
      true
    );
    expect(verifyOAuthState("abcdef1234567890", "abcdef1234567891")).toBe(
      false
    );
    expect(verifyOAuthState("short", "muchlongerstate")).toBe(false);
    expect(verifyOAuthState("", "abcdef1234567890")).toBe(false);
    expect(verifyOAuthState(null, "abcdef1234567890")).toBe(false);
    expect(verifyOAuthState("abcdef1234567890", undefined)).toBe(false);
  });
});

describe("parseGoogleOAuthCookie", () => {
  it("parses valid payloads, sanitizes next, and rejects malformed data", () => {
    expect(
      parseGoogleOAuthCookie(
        JSON.stringify({
          state: "0123456789abcdef",
          nonce: "fedcba9876543210",
          next: "/admin",
        })
      )
    ).toEqual({
      state: "0123456789abcdef",
      nonce: "fedcba9876543210",
      next: "/admin",
    });

    expect(
      parseGoogleOAuthCookie(
        JSON.stringify({
          state: "0123456789abcdef",
          nonce: "fedcba9876543210",
          next: "//evil.example",
        })
      )
    ).toEqual({
      state: "0123456789abcdef",
      nonce: "fedcba9876543210",
      next: "/",
    });

    expect(parseGoogleOAuthCookie(undefined)).toBeNull();
    expect(parseGoogleOAuthCookie("not-json")).toBeNull();
    expect(
      parseGoogleOAuthCookie(
        JSON.stringify({
          state: "short",
          nonce: "fedcba9876543210",
          next: "/",
        })
      )
    ).toBeNull();
    expect(
      parseGoogleOAuthCookie(
        JSON.stringify({
          state: "0123456789abcdef",
          nonce: "short",
          next: "/",
        })
      )
    ).toBeNull();
  });
});

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: "RS256" })).toString(
    "base64url"
  );
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.signature`;
}

describe("extractGoogleGivenName", () => {
  it("extracts normalized multi-word given_name and ignores missing or malformed tokens", () => {
    expect(
      extractGoogleGivenName(
        makeFakeJwt({ given_name: "  Zeyan   Amilee  ", family_name: "Irabagon" })
      )
    ).toBe("Zeyan Amilee");
    expect(
      extractGoogleGivenName(makeFakeJwt({ name: "Zeyan Amilee Irabagon" }))
    ).toBeNull();
    expect(extractGoogleGivenName("not-a-jwt")).toBeNull();
    expect(extractGoogleGivenName("a.!!!.c")).toBeNull();
  });
});
