import type { ReactNode } from "react";
import type { Course } from "@/types/cs2do";

/**
 * Faint line drawings behind each requirement row, one per course, so a course
 * can be recognized by its picture as well as its color. UPM calendar items and
 * courses without a drawing yet stay plain.
 *
 * Every drawing shares a 420x84 canvas, is weighted to the right (row text sits
 * on the left), and uses `currentColor` so it follows the course color and theme.
 *
 * Render it inside a row's date line. On phones it is a flex item that shrinks to
 * the space left beside the date, so it never covers text. From `md` up it fills
 * the right side of the nearest positioned ancestor, behind the row.
 */

const solid = { fill: "currentColor", stroke: "none" } as const;
const tint = { fill: "currentColor", fillOpacity: 0.28 } as const;

/** Bell curve centered on `c`, `w` wide on each side and `h` tall. */
function bell(c: number, w: number, h: number, base = 76): string {
  const y = base - h;
  return `M${c - w} ${base} C${c - w * 0.45} ${base} ${c - w * 0.4} ${y} ${c} ${y} S${c + w * 0.45} ${base} ${c + w} ${base}`;
}

/** Web Programming: a browser window and a closing tag. */
const web = (
  <>
    <rect x="262" y="8" width="146" height="96" rx="7" />
    <path d="M262 25h146" />
    <g {...solid}>
      <circle cx="273" cy="16.5" r="2.6" />
      <circle cx="282" cy="16.5" r="2.6" />
      <circle cx="291" cy="16.5" r="2.6" />
    </g>
    <rect x="304" y="12.5" width="94" height="8" rx="4" />
    <rect x="273" y="34" width="54" height="30" rx="3" {...tint} />
    <path d="M338 38h58M338 48h44M338 58h52" />
    <path d="M273 74h34M318 74h34M363 74h34" strokeWidth="7" strokeOpacity="0.5" />
    <g strokeWidth="5">
      <path d="M176 24l-22 18 22 18M212 24l22 18-22 18M203 18l-18 48" />
    </g>
    <path d="M58 24h44M72 36h50M72 48h34M58 60h44" strokeOpacity="0.7" />
  </>
);

/** Ethical & Social Issues: people weighed against a machine. */
const ethics = (
  <>
    <path d="M330 10v64M306 76h48" strokeWidth="3" />
    <circle cx="330" cy="12" r="4.5" {...solid} />
    <path d="M268 24l124-10" strokeWidth="3" />
    <path d="M268 24l-20 34M268 24l20 34M392 14l-20 34M392 14l20 34" />
    <path d="M244 58h48a24 13 0 0 1-48 0z" {...tint} />
    <path d="M368 48h48a24 13 0 0 1-48 0z" {...tint} />
    <circle cx="260" cy="42" r="4.5" {...solid} />
    <path d="M252 57a8 9 0 0 1 16 0z" {...solid} />
    <circle cx="276" cy="42" r="4.5" {...solid} />
    <path d="M268 57a8 9 0 0 1 16 0z" {...solid} />
    <rect x="383" y="31" width="18" height="15" rx="2" {...solid} />
    <path d="M108 24h76a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8h-48l-14 13v-13h-14a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" />
    <path d="M116 36h60M116 46h38" />
  </>
);

/** Logic Design: gates wired into a circuit. */
const logic = (
  <>
    <path d="M298 8h16a17 17 0 0 1 0 34h-16z" {...tint} />
    <path d="M298 50l25 13-25 13z" {...tint} />
    <circle cx="327.500" cy="63" r="4" />
    <path d="M352 24q11 18 0 36q27 0 41-18q-14-18-41-18z" {...tint} />
    <path d="M331 25h14v7h11M332 63h13V52h11M393 42h27" />
    <path d="M298 17h-34M298 33h-50v30h50M264 17v-9" />
    <circle cx="248" cy="33" r="3.500" {...solid} />
    <circle cx="264" cy="17" r="3.500" {...solid} />
    <path d="M160 20q11 18 0 36q27 0 41-18q-14-18-41-18zM153 20q11 18 0 36" />
    <path d="M201 38h30v-5h17M158 29h-46M158 47h-30v20H84" />
    <circle cx="108" cy="29" r="4" />
    <circle cx="80" cy="67" r="4" />
  </>
);

/** Operating Systems: a CPU schedule beside kernel rings. */
const os = (
  <>
    <path d="M118 6v72M166 6v72M214 6v72M262 6v72" strokeOpacity="0.45" strokeDasharray="3 5" />
    <g {...solid} fillOpacity="0.6">
      <rect x="118" y="10" width="48" height="11" rx="2.500" />
      <rect x="214" y="10" width="26" height="11" rx="2.500" />
      <rect x="166" y="28" width="30" height="11" rx="2.500" />
      <rect x="196" y="46" width="18" height="11" rx="2.500" />
      <rect x="240" y="46" width="44" height="11" rx="2.500" />
    </g>
    <rect x="70" y="28" width="48" height="11" rx="2.500" />
    <rect x="240" y="28" width="34" height="11" rx="2.500" />
    <rect x="118" y="46" width="48" height="11" rx="2.500" />
    <rect x="166" y="64" width="74" height="11" rx="2.500" />
    <circle cx="362" cy="42" r="11" {...solid} />
    <circle cx="362" cy="42" r="24" />
    <circle cx="362" cy="42" r="38" />
    <circle cx="362" cy="42" r="53" />
    <path d="M362 18V4M383 54l12 7M341 54l-12 7" strokeWidth="3" />
  </>
);

/** Bayesian Models: a wide prior sharpening into a posterior. */
const bayes = (
  <>
    <path d="M70 76h350" />
    <path d={bell(212, 138, 32)} />
    <path d={bell(356, 92, 46)} strokeDasharray="6 5" />
    <path d={`${bell(300, 62, 68)}z`} {...tint} strokeWidth="3" />
    <path d="M300 8v68" strokeDasharray="2 5" />
    <path d="M212 76v5M300 76v5M356 76v5" />
  </>
);

/** Linear Algebra: a sheared grid, two vectors and a matrix. */
const linearAlgebra = (
  <>
    <path
      d="M226 84l44-84M262 84l44-84M298 84l44-84M334 84l44-84M370 84l44-84M236 66h184M246 47h174M256 28h164M266 9h154"
      strokeOpacity="0.55"
    />
    <path d="M271 66h72l20-38h-72z" {...tint} stroke="none" />
    <path d="M271 66h70M271 66l19-36" strokeWidth="3.500" />
    <path d="M352 66l-14-6v12zM294 22l-11 11 11 5.500z" {...solid} />
    <circle cx="271" cy="66" r="4" {...solid} />
    <path d="M124 14h-12v56h12M190 14h12v56h-12" strokeWidth="3" />
    <g {...solid}>
      <circle cx="134" cy="26" r="4" />
      <circle cx="157" cy="26" r="4" fillOpacity="0.45" />
      <circle cx="180" cy="26" r="4" fillOpacity="0.45" />
      <circle cx="134" cy="42" r="4" fillOpacity="0.45" />
      <circle cx="157" cy="42" r="4" />
      <circle cx="180" cy="42" r="4" fillOpacity="0.45" />
      <circle cx="134" cy="58" r="4" fillOpacity="0.45" />
      <circle cx="157" cy="58" r="4" fillOpacity="0.45" />
      <circle cx="180" cy="58" r="4" />
    </g>
  </>
);

/** Probability Models: dice and a binomial histogram. */
const probability = (
  <>
    <g transform="rotate(-12 312 44)">
      <rect x="286" y="18" width="52" height="52" rx="9" {...tint} strokeWidth="2.500" />
      <g {...solid}>
        <circle cx="299" cy="31" r="4.500" />
        <circle cx="325" cy="31" r="4.500" />
        <circle cx="312" cy="44" r="4.500" />
        <circle cx="299" cy="57" r="4.500" />
        <circle cx="325" cy="57" r="4.500" />
      </g>
    </g>
    <g transform="rotate(14 380 38)">
      <rect x="356" y="14" width="48" height="48" rx="9" strokeWidth="2.500" />
      <g {...solid}>
        <circle cx="368" cy="26" r="4.200" />
        <circle cx="380" cy="38" r="4.200" />
        <circle cx="392" cy="50" r="4.200" />
      </g>
    </g>
    <path d="M100 76h164" />
    <g {...solid} fillOpacity="0.6">
      <rect x="106" y="70" width="17" height="6" />
      <rect x="128" y="56" width="17" height="20" />
      <rect x="150" y="34" width="17" height="42" />
      <rect x="172" y="18" width="17" height="58" />
      <rect x="194" y="34" width="17" height="42" />
      <rect x="216" y="56" width="17" height="20" />
      <rect x="238" y="70" width="17" height="6" />
    </g>
  </>
);

/** Programming Languages: tokens parsed into a syntax tree. */
const languages = (
  <>
    <path d="M322.500 18l-31.500 18M337.500 18l31.500 18M279 46.500l-19 15.500M289 46.500l19 15.500M371 46.500l-17 15.500M381 46.500l19 15.500" />
    <circle cx="330" cy="13" r="8.500" {...solid} />
    <circle cx="284" cy="40" r="8" {...tint} />
    <circle cx="376" cy="40" r="8" {...tint} />
    <rect x="250" y="62" width="20" height="14" rx="3" />
    <rect x="298" y="62" width="20" height="14" rx="3" />
    <rect x="344" y="62" width="20" height="14" rx="3" />
    <rect x="390" y="62" width="20" height="14" rx="3" />
    <path d="M166 14c10 0 12 6 15 14l16 42M183 34l-20 36" strokeWidth="5" />
    <rect x="62" y="34" width="22" height="16" rx="3" />
    <rect x="90" y="34" width="14" height="16" rx="3" />
    <rect x="110" y="34" width="32" height="16" rx="3" />
    <path d="M208 42h26M227 35l8 7-8 7" />
  </>
);

/** Database Systems: related tables feeding a store. */
const database = (
  <>
    <path d="M338 14v54c0 6 15 11 34 11s34-5 34-11V14" />
    <ellipse cx="372" cy="14" rx="34" ry="9.500" {...tint} />
    <path d="M338 33c0 6 15 11 34 11s34-5 34-11M338 51c0 6 15 11 34 11s34-5 34-11" />
    <rect x="216" y="12" width="74" height="58" rx="4" />
    <path d="M216 16a4 4 0 0 1 4-4h66a4 4 0 0 1 4 4v10h-74z" {...solid} fillOpacity="0.6" />
    <path d="M216 41h74M216 55h74M238 26v44" />
    <rect x="88" y="22" width="66" height="44" rx="4" />
    <path d="M88 26a4 4 0 0 1 4-4h58a4 4 0 0 1 4 4v9H88z" {...solid} fillOpacity="0.6" />
    <path d="M88 50h66M108 35v31" />
    <path d="M154 48h62M206 48l10-8M206 48l10 8M163 42v12M290 42h48M299 36v12M328 42l10-7M328 42l10 7" />
  </>
);

/** Computer Organization: a processor and the assembly it runs. */
const architecture = (
  <>
    <rect x="322" y="12" width="60" height="60" rx="6" strokeWidth="2.500" />
    <rect x="336" y="26" width="32" height="32" rx="3" {...tint} />
    <path d="M334 12V3M346 12V3M358 12V3M370 12V3M334 72v10M346 72v10M358 72v10M370 72v10M382 24h38M382 36h16l8-8h14M382 48h16l8 8h14M382 60h38" />
    <path d="M322 24h-22l-9-10h-15M322 36h-46M322 48h-46M322 60h-22l-9 10h-15" />
    <g {...solid}>
      <circle cx="273" cy="14" r="3.500" />
      <circle cx="273" cy="36" r="3.500" />
      <circle cx="273" cy="48" r="3.500" />
      <circle cx="273" cy="70" r="3.500" />
    </g>
    <g
      {...solid}
      fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      fontSize="14"
      fontWeight="700"
    >
      <text x="122" y="24">lw  t0, 0(a1)</text>
      <text x="122" y="46">add t0, t0, t1</text>
      <text x="122" y="68">sw  t0, 4(a1)</text>
    </g>
  </>
);

const COURSE_ART: Record<string, ReactNode> = {
  "CMSC 121": web,
  "CMSC 171": ethics,
  "CMSC 130": logic,
  "CMSC 125": os,
  "Stat 122": bayes,
  "Math 120": linearAlgebra,
  "Stat 121": probability,
  "CMSC 124": languages,
  "CMSC 127": database,
  "CMSC 135": architecture,
};

interface CourseBannerProps {
  course: Pick<Course, "code" | "color_token"> | null | undefined;
  /** Past or completed items drop their course color. */
  muted?: boolean;
}

export function CourseBanner({ course, muted = false }: CourseBannerProps) {
  const art = course ? COURSE_ART[course.code] : null;
  if (!course || !art) return null;

  const color = muted
    ? "var(--cs2do-ink-secondary)"
    : `var(--cs2do-c-${course.color_token}-dot)`;

  return (
    <svg
      viewBox="0 0 420 84"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-muted={muted || undefined}
      style={{ color }}
      className="cs2do-course-banner pointer-events-none -my-2 ml-auto aspect-[5/1] h-auto min-w-0 max-w-40 flex-1 md:absolute md:inset-y-0 md:right-0 md:-z-10 md:my-0 md:aspect-auto md:h-full md:w-full md:max-w-[440px]"
    >
      {art}
    </svg>
  );
}
