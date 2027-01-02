import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  CS2DO_ICON_PATHS,
  CS2DO_LOCKUP_PATHS,
  CS2DO_LOCKUP_VIEWBOX,
} from "@/lib/brand/cs2do-logo-paths";
import {
  LINK_PREVIEW_PALETTES,
  type LinkPreviewPalette,
} from "@/lib/brand/link-preview-palettes";
import { LINK_PREVIEW_SIZE, type LinkLook } from "@/lib/link-looks";

// Chat apps shrink this image to about 450px wide, so keep text at 27px or more.
// Update the semester and the sample subjects below each semester.
const SEMESTER = "2nd Sem, AY 2026–2027";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TODAY = 12;

interface SampleDay {
  day: number;
  subjects?: Array<[code: string, color: "past" | "violet" | "blue" | "orange"]>;
}

// Thursday to Saturday. The logo covers the other four columns.
const WEEKS: SampleDay[][] = [
  [
    { day: 4, subjects: [["Stat 122", "past"]] },
    { day: 5, subjects: [["CMSC 125", "past"]] },
    { day: 6 },
  ],
  [
    {
      day: 11,
      subjects: [
        ["CMSC 121", "past"],
        ["CMSC 130", "past"],
      ],
    },
    { day: 12, subjects: [["CMSC 124", "violet"]] },
    { day: 13 },
  ],
  [
    { day: 18, subjects: [["CMSC 127", "blue"]] },
    { day: 19, subjects: [["CMSC 135", "orange"]] },
    { day: 20 },
  ],
  // Only the dates of this week fit, so it has no subjects.
  [{ day: 25 }, { day: 26 }, { day: 27 }],
];

const COLUMN = 172;
const ROW = 164;
const BRAND_WIDTH = LINK_PREVIEW_SIZE.width - COLUMN * 3;

function DayCell({
  day,
  subjects = [],
  palette,
}: SampleDay & { palette: LinkPreviewPalette }) {
  const isPast = day < TODAY;
  const isToday = day === TODAY;
  return (
    <div
      style={{
        width: COLUMN,
        height: ROW,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        gap: 6,
        padding: 10,
        borderRight: `2px solid ${palette.hairline}`,
        borderBottom: `2px solid ${palette.hairline}`,
        backgroundColor: isToday
          ? palette.todayBg
          : isPast
          ? palette.pastBg
          : "#FFFFFF",
      }}
    >
      <div
        style={{
          width: COLUMN - 22,
          height: 48,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            width: isToday ? 50 : 46,
            height: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 25,
            backgroundColor: isToday ? palette.primary : "transparent",
            color: isToday
              ? "#FFFFFF"
              : isPast
              ? palette.pastDay
              : palette.ink,
            fontSize: 32,
            fontWeight: 600,
          }}
        >
          {day}
        </div>
        {isPast && subjects.length > 0 && (
          <svg width="38" height="38" viewBox="45.7 13.6 137 137" fill="none">
            <path d={CS2DO_ICON_PATHS.checkNodes} fill={palette.accent} />
          </svg>
        )}
      </div>
      {subjects.map(([code, color]) => (
        <div
          key={code}
          style={{
            width: COLUMN - 22,
            height: 42,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: `2px solid ${palette[color].border}`,
            borderRadius: 6,
            backgroundColor: palette[color].bg,
            color: palette[color].text,
            fontSize: 27,
            fontWeight: 600,
            whiteSpace: "nowrap",
          }}
        >
          {code}
        </div>
      ))}
    </div>
  );
}

function Logo({ palette }: { palette: LinkPreviewPalette }) {
  return (
    <svg width="570" height="132" viewBox={CS2DO_LOCKUP_VIEWBOX} fill="none">
      {CS2DO_LOCKUP_PATHS.braces.map((d, index) => (
        <path key={`brace-${index}`} d={d} fill={palette.primary} />
      ))}
      <path d={CS2DO_LOCKUP_PATHS.checkNodes} fill={palette.accent} />
      {[...CS2DO_LOCKUP_PATHS.cs, ...CS2DO_LOCKUP_PATHS.doLetters].map(
        (d, index) => (
          <path
            key={`letter-${index}`}
            d={d}
            fill={palette.ink}
            fillRule="evenodd"
            clipRule="evenodd"
          />
        )
      )}
      <path d={CS2DO_LOCKUP_PATHS.two} fill={palette.primary} />
      {CS2DO_LOCKUP_PATHS.pixels.map((pixel, index) => (
        <rect key={`pixel-${index}`} {...pixel} fill={palette.accent} />
      ))}
    </svg>
  );
}

const readFont = (file: string) =>
  readFile(join(process.cwd(), "src/app/fonts/og", file));

/** A calendar page where the logo takes the place of the first four days. */
export async function renderLinkPreview(look: LinkLook) {
  const palette = LINK_PREVIEW_PALETTES[look];
  const size = LINK_PREVIEW_SIZE;
  const [besley, asapMedium, asapSemibold] = await Promise.all([
    readFont("besley-700.ttf"),
    readFont("asap-500.ttf"),
    readFont("asap-600.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: size.width,
          height: size.height,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          backgroundColor: palette.canvas,
          color: palette.ink,
          fontFamily: "Asap",
          fontWeight: 500,
        }}
      >
        <div
          style={{
            width: size.width,
            height: 14,
            flexShrink: 0,
            backgroundColor: palette.accent,
          }}
        />

        <div
          style={{
            height: 62,
            display: "flex",
            flexShrink: 0,
            alignItems: "center",
            backgroundColor: palette.primary,
            color: "#FFFFFF",
            fontSize: 30,
            fontWeight: 600,
          }}
        >
          {WEEKDAYS.map((weekday, index) => (
            <div
              key={weekday}
              style={{
                width: index === 0 ? COLUMN - 4 : COLUMN,
                display: "flex",
                flexShrink: 0,
                paddingLeft: index === 0 ? 18 : 22,
              }}
            >
              {weekday}
            </div>
          ))}
        </div>

        <div style={{ height: 554, display: "flex", flexShrink: 0 }}>
          <div
            style={{
              width: BRAND_WIDTH,
              height: 554,
              display: "flex",
              flexDirection: "column",
              flexShrink: 0,
              justifyContent: "space-between",
              padding: "36px 0 40px 52px",
              borderRight: `2px solid ${palette.hairline}`,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                color: palette.muted,
                fontSize: 32,
                fontWeight: 600,
                lineHeight: 1.3,
              }}
            >
              <div>UP Manila · BS Computer Science</div>
              <div>{SEMESTER}</div>
            </div>

            <Logo palette={palette} />

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  fontFamily: "Besley",
                  fontSize: 50,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.16,
                }}
              >
                <div>Shared Calendar</div>
                <div>&amp; Deadlines</div>
              </div>
              <div style={{ color: palette.muted, fontSize: 30 }}>
                Health Informatics &amp; Statistical Computing
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {WEEKS.map((week) => (
              <div key={week[0].day} style={{ display: "flex", flexShrink: 0 }}>
                {week.map((sample) => (
                  <DayCell key={sample.day} {...sample} palette={palette} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Besley", data: besley, weight: 700 },
        { name: "Asap", data: asapMedium, weight: 500 },
        { name: "Asap", data: asapSemibold, weight: 600 },
      ],
    }
  );
}
