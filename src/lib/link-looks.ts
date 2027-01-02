import type { ThemeId } from "@/types/cs2do";

export const SITE_URL = "https://cs2do.vercel.app";

export const LINK_PREVIEW_ALT = "CS2DO — UPM BSCS Shared Calendar & Deadlines";
export const LINK_PREVIEW_SIZE = {
  width: 1200,
  height: 630,
};

/** Themes the link preview comes in. The plain link always shows Classic. */
export const LINK_LOOKS = [
  "classic",
  "harbor",
  "sakura",
  "matcha",
] as const satisfies readonly ThemeId[];

export type LinkLook = (typeof LINK_LOOKS)[number];

export function normalizeLinkLook(value: unknown): LinkLook {
  return LINK_LOOKS.find((look) => look === value) ?? "classic";
}

/**
 * Chat apps save one preview per link, so a random image behind a single link
 * would never change. Each look gets its own link instead.
 */
export function getLinkForLook(look: LinkLook): string {
  return look === "classic" ? SITE_URL : `${SITE_URL}/?look=${look}`;
}

export function pickRandomLook(random: () => number = Math.random): LinkLook {
  return LINK_LOOKS[Math.floor(random() * LINK_LOOKS.length)] ?? "classic";
}
