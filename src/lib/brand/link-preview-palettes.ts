import type { LinkLook } from "@/lib/link-looks";

export interface PillColors {
  bg: string;
  text: string;
  border: string;
}

export interface LinkPreviewPalette {
  canvas: string;
  primary: string;
  accent: string;
  ink: string;
  muted: string;
  hairline: string;
  todayBg: string;
  pastBg: string;
  /** Only in this image: past text, lighter than on the board. */
  pastDay: string;
  past: PillColors;
  violet: PillColors;
  blue: PillColors;
  orange: PillColors;
}

/**
 * Images can't read CSS variables, so these copy each theme's tokens. A test
 * compares them with the theme files.
 */
export const LINK_PREVIEW_PALETTES: Record<LinkLook, LinkPreviewPalette> = {
  classic: {
    canvas: "#F8F6F1",
    primary: "#7B1113",
    accent: "#0F5132",
    ink: "#171B1F",
    muted: "#5A626A",
    hairline: "#E1DDD3",
    todayBg: "#FDF1F1",
    pastBg: "#F5F3EE",
    pastDay: "#9AA0A6",
    past: { bg: "#EBE7DE", text: "#8A8F94", border: "#D6D1C6" },
    violet: { bg: "#CFAEF2", text: "#522180", border: "#B789E8" },
    blue: { bg: "#9CC6F5", text: "#12417A", border: "#72ACEE" },
    orange: { bg: "#F9BE82", text: "#7C2F00", border: "#EA9C4F" },
  },
  harbor: {
    canvas: "#F3F7FB",
    primary: "#1A4B8C",
    accent: "#0D7490",
    ink: "#112033",
    muted: "#50647A",
    hairline: "#D4E0EC",
    todayBg: "#EDF4FC",
    pastBg: "#EFF4F9",
    pastDay: "#8FA1B4",
    past: { bg: "#E1EAF3", text: "#7D90A4", border: "#C9D6E4" },
    violet: { bg: "#CFAAF2", text: "#411769", border: "#B584E6" },
    blue: { bg: "#95C5F5", text: "#0A3661", border: "#68AAEC" },
    orange: { bg: "#F8BB7C", text: "#632500", border: "#E89847" },
  },
  sakura: {
    canvas: "#FDF6F8",
    primary: "#B82E65",
    accent: "#2F6F55",
    ink: "#271721",
    muted: "#6D5664",
    hairline: "#ECD8DF",
    todayBg: "#FCEBF2",
    pastBg: "#F8EFF2",
    pastDay: "#AA95A0",
    past: { bg: "#EEDEE5", text: "#9A838F", border: "#DEC8D1" },
    violet: { bg: "#C6AAF2", text: "#381668", border: "#AB84E8" },
    blue: { bg: "#9AC4F4", text: "#0C315E", border: "#6FA8EB" },
    orange: { bg: "#F7BE7C", text: "#5A2400", border: "#E69D4C" },
  },
  matcha: {
    canvas: "#F4F7F2",
    primary: "#1F6B45",
    accent: "#8F5A1B",
    ink: "#142119",
    muted: "#53665A",
    hairline: "#D5DFD0",
    todayBg: "#EBF6EF",
    pastBg: "#F0F4ED",
    pastDay: "#93A297",
    past: { bg: "#E3EBE0", text: "#819186", border: "#CBD6C6" },
    violet: { bg: "#CBA8EE", text: "#3C1561", border: "#B182E2" },
    blue: { bg: "#98C3F4", text: "#0C2E59", border: "#6DA7EC" },
    orange: { bg: "#F6B97A", text: "#5F2300", border: "#E59748" },
  },
};
