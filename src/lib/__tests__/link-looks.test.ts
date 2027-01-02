import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LINK_PREVIEW_PALETTES } from "@/lib/brand/link-preview-palettes";
import {
  LINK_LOOKS,
  getLinkForLook,
  normalizeLinkLook,
  pickRandomLook,
} from "@/lib/link-looks";

describe("link looks", () => {
  it("gives each look its own link and keeps Classic plain", () => {
    expect(LINK_LOOKS.map(getLinkForLook)).toEqual([
      "https://cs2do.vercel.app",
      "https://cs2do.vercel.app/?look=harbor",
      "https://cs2do.vercel.app/?look=sakura",
      "https://cs2do.vercel.app/?look=matcha",
    ]);
  });

  it("can pick every look", () => {
    expect([0, 0.25, 0.5, 0.999].map((n) => pickRandomLook(() => n))).toEqual([
      ...LINK_LOOKS,
    ]);
  });

  it("falls back to Classic for anything else", () => {
    for (const value of [undefined, "midnight", "", ["sakura", "matcha"]]) {
      expect(normalizeLinkLook(value)).toBe("classic");
    }
  });
});

describe("link preview palettes", () => {
  it.each(LINK_LOOKS)("%s matches its theme file", (look) => {
    const css = readFileSync(
      look === "classic" ? "src/app/globals.css" : `src/app/themes/${look}.css`,
      "utf8"
    );
    const block = css.slice(css.indexOf(`[data-theme="${look}"]`));
    const token = (name: string) =>
      block.match(new RegExp(`--cs2do-${name}:\\s*([^;]+);`))?.[1].toUpperCase();
    const p = LINK_PREVIEW_PALETTES[look];

    expect({
      canvas: p.canvas,
      "logo-primary": p.primary,
      "logo-accent": p.accent,
      ink: p.ink,
      "ink-secondary": p.muted,
      border: p.hairline,
      "maroon-tint": p.todayBg,
      "past-surface": p.pastBg,
      "past-pill-bg": p.past.bg,
      "past-border": p.past.border,
    }).toEqual(
      Object.fromEntries(
        [
          "canvas",
          "logo-primary",
          "logo-accent",
          "ink",
          "ink-secondary",
          "border",
          "maroon-tint",
          "past-surface",
          "past-pill-bg",
          "past-border",
        ].map((name) => [name, token(name)])
      )
    );
    for (const color of ["violet", "blue", "orange"] as const) {
      expect(p[color]).toEqual({
        bg: token(`c-${color}-pill-bg`),
        text: token(`c-${color}-pill-text`),
        border: token(`c-${color}-pill-border`),
      });
    }
  });
});
