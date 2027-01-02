import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  CS2DO_DEFAULT_LOGO_COLORS,
  CS2DO_ICON_PATHS,
  CS2DO_LOCKUP_PATHS,
  CS2DO_LOCKUP_VIEWBOX,
} from "@/lib/brand/cs2do-logo-paths";

export const alt = "CS2DO — UPM BSCS Shared Calendar & Deadlines";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

// Chat apps shrink this image to about 450px wide, so keep text at 27px or more.
// Update the semester and the sample subjects below each semester.
const SEMESTER = "2nd Sem, AY 2026–2027";

// The image can't read CSS variables. These match the Classic theme in globals.css.
const MAROON = CS2DO_DEFAULT_LOGO_COLORS.primary;
const FOREST = CS2DO_DEFAULT_LOGO_COLORS.accent;
const INK = CS2DO_DEFAULT_LOGO_COLORS.ink;
const MUTED = "#5A626A";
const HAIRLINE = "#E1DDD3";

interface PillColors {
  bg: string;
  text: string;
  border: string;
}

const PAST: PillColors = { bg: "#EBE7DE", text: "#8A8F94", border: "#D6D1C6" };
const VIOLET: PillColors = { bg: "#CFAEF2", text: "#522180", border: "#B789E8" };
const BLUE: PillColors = { bg: "#9CC6F5", text: "#12417A", border: "#72ACEE" };
const ORANGE: PillColors = { bg: "#F9BE82", text: "#7C2F00", border: "#EA9C4F" };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TODAY = 12;

interface SampleDay {
  day: number;
  subjects?: Array<[code: string, colors: PillColors]>;
}

// Thursday to Saturday. The logo covers the other four columns.
const WEEKS: SampleDay[][] = [
  [
    { day: 4, subjects: [["Stat 122", PAST]] },
    { day: 5, subjects: [["CMSC 125", PAST]] },
    { day: 6 },
  ],
  [
    {
      day: 11,
      subjects: [
        ["CMSC 121", PAST],
        ["CMSC 130", PAST],
      ],
    },
    { day: 12, subjects: [["CMSC 124", VIOLET]] },
    { day: 13 },
  ],
  [
    { day: 18, subjects: [["CMSC 127", BLUE]] },
    { day: 19, subjects: [["CMSC 135", ORANGE]] },
    { day: 20 },
  ],
  // Only the dates of this week fit, so it has no subjects.
  [{ day: 25 }, { day: 26 }, { day: 27 }],
];

const COLUMN = 172;
const ROW = 164;
const BRAND_WIDTH = size.width - COLUMN * 3;

function DayCell({ day, subjects = [] }: SampleDay) {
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
        borderRight: `2px solid ${HAIRLINE}`,
        borderBottom: `2px solid ${HAIRLINE}`,
        backgroundColor: isToday ? "#FDF1F1" : isPast ? "#F5F3EE" : "#FFFFFF",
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
            backgroundColor: isToday ? MAROON : "transparent",
            color: isToday ? "#FFFFFF" : isPast ? "#9AA0A6" : INK,
            fontSize: 32,
            fontWeight: 600,
          }}
        >
          {day}
        </div>
        {isPast && subjects.length > 0 && (
          <svg width="38" height="38" viewBox="45.7 13.6 137 137" fill="none">
            <path d={CS2DO_ICON_PATHS.checkNodes} fill={FOREST} />
          </svg>
        )}
      </div>
      {subjects.map(([code, colors]) => (
        <div
          key={code}
          style={{
            width: COLUMN - 22,
            height: 42,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: `2px solid ${colors.border}`,
            borderRadius: 6,
            backgroundColor: colors.bg,
            color: colors.text,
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

function Logo() {
  return (
    <svg width="570" height="132" viewBox={CS2DO_LOCKUP_VIEWBOX} fill="none">
      {CS2DO_LOCKUP_PATHS.braces.map((d, index) => (
        <path key={`brace-${index}`} d={d} fill={MAROON} />
      ))}
      <path d={CS2DO_LOCKUP_PATHS.checkNodes} fill={FOREST} />
      {[...CS2DO_LOCKUP_PATHS.cs, ...CS2DO_LOCKUP_PATHS.doLetters].map(
        (d, index) => (
          <path
            key={`letter-${index}`}
            d={d}
            fill={INK}
            fillRule="evenodd"
            clipRule="evenodd"
          />
        )
      )}
      <path d={CS2DO_LOCKUP_PATHS.two} fill={MAROON} />
      {CS2DO_LOCKUP_PATHS.pixels.map((pixel, index) => (
        <rect key={`pixel-${index}`} {...pixel} fill={FOREST} />
      ))}
    </svg>
  );
}

const readFont = (file: string) =>
  readFile(join(process.cwd(), "src/app/fonts/og", file));

/** A calendar page where the logo takes the place of the first four days. */
export default async function OpenGraphImage() {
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
          backgroundColor: "#F8F6F1",
          color: INK,
          fontFamily: "Asap",
          fontWeight: 500,
        }}
      >
        <div
          style={{
            width: size.width,
            height: 14,
            flexShrink: 0,
            backgroundColor: FOREST,
          }}
        />

        <div
          style={{
            height: 62,
            display: "flex",
            flexShrink: 0,
            alignItems: "center",
            backgroundColor: MAROON,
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
              borderRight: `2px solid ${HAIRLINE}`,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                color: MUTED,
                fontSize: 32,
                fontWeight: 600,
                lineHeight: 1.3,
              }}
            >
              <div>UP Manila · BS Computer Science</div>
              <div>{SEMESTER}</div>
            </div>

            <Logo />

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
              <div style={{ color: MUTED, fontSize: 30 }}>
                Health Informatics &amp; Statistical Computing
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {WEEKS.map((week) => (
              <div key={week[0].day} style={{ display: "flex", flexShrink: 0 }}>
                {week.map((sample) => (
                  <DayCell key={sample.day} {...sample} />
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
