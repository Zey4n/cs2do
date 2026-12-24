import {
  CS2DO_ICON_PATHS,
  CS2DO_ICON_VIEWBOX,
} from "@/lib/brand/cs2do-logo-paths";

export function CS2DOLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="cs2do-page-canvas relative z-10 flex min-h-[var(--cs2do-svh)] flex-col items-center justify-center px-4"
    >
      <div
        className="cs2do-top-ribbon fixed inset-x-0 top-0 z-30 h-[3px]"
        aria-hidden="true"
      />

      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={CS2DO_ICON_VIEWBOX}
        fill="none"
        aria-hidden="true"
        className="h-16 w-16 overflow-visible sm:h-[72px] sm:w-[72px]"
      >
        <defs>
          <mask
            id="cs2do-loader-check-mask"
            maskUnits="userSpaceOnUse"
            x="-20"
            y="-20"
            width="224"
            height="224"
          >
            <path
              d="M 46 71 L 94 118 L 182 30"
              fill="none"
              stroke="white"
              strokeWidth="36"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
              className="cs2do-loader-check-mask-stroke"
            />
          </mask>
        </defs>

        <g className="cs2do-loader-brace-left">
          <path
            d={CS2DO_ICON_PATHS.braces[0]}
            fill="var(--cs2do-logo-primary, #7B1113)"
          />
        </g>

        <g className="cs2do-loader-brace-right">
          {CS2DO_ICON_PATHS.braces.slice(1).map((d, index) => (
            <path
              key={index}
              d={d}
              fill="var(--cs2do-logo-primary, #7B1113)"
            />
          ))}
        </g>

        <circle
          cx="61"
          cy="86"
          r="14"
          fill="var(--cs2do-logo-accent, #0F5132)"
          className="cs2do-loader-node-pulse"
          style={{ animationDelay: "0.08s" }}
        />
        <circle
          cx="94"
          cy="118"
          r="14"
          fill="var(--cs2do-logo-accent, #0F5132)"
          className="cs2do-loader-node-pulse"
          style={{ animationDelay: "0.26s" }}
        />
        <circle
          cx="167"
          cy="45"
          r="14"
          fill="var(--cs2do-logo-accent, #0F5132)"
          className="cs2do-loader-node-pulse"
          style={{ animationDelay: "0.48s" }}
        />

        <path
          d={CS2DO_ICON_PATHS.checkNodes}
          fill="var(--cs2do-logo-accent, #0F5132)"
          opacity="0.2"
        />

        <path
          d={CS2DO_ICON_PATHS.checkNodes}
          fill="var(--cs2do-logo-accent, #0F5132)"
          mask="url(#cs2do-loader-check-mask)"
          className="cs2do-loader-check-fg"
        />
      </svg>

      <div
        aria-hidden="true"
        className="mt-5 h-[2px] w-28 overflow-hidden rounded-full bg-hairline"
      >
        <div className="cs2do-loader-sweep h-full w-2/5 rounded-full bg-accent" />
      </div>

      <span className="sr-only">Loading CS2DO…</span>
    </div>
  );
}
