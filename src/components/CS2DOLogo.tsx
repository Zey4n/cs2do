import {
  CS2DO_ICON_PATHS,
  CS2DO_ICON_VIEWBOX,
  CS2DO_LOCKUP_PATHS,
  CS2DO_LOCKUP_VIEWBOX,
} from "@/lib/brand/cs2do-logo-paths";

interface CS2DOIconProps {
  className?: string;
  surfaceColor?: string;
}

export function CS2DOIcon({
  className = "h-8 w-8",
}: CS2DOIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={CS2DO_ICON_VIEWBOX}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {CS2DO_ICON_PATHS.braces.map((d, index) => (
        <path
          key={index}
          d={d}
          fill="var(--cs2do-logo-primary, #7B1113)"
        />
      ))}
      <path
        d={CS2DO_ICON_PATHS.checkNodes}
        fill="var(--cs2do-logo-accent, #0F5132)"
      />
    </svg>
  );
}

/** The check from the logo on its own, in the current text color. */
export function CS2DOCheck({
  className,
  label,
}: {
  className?: string;
  label: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="45.7 30 137 104.3"
      fill="currentColor"
      role="img"
      aria-label={label}
      className={className}
    >
      <path d={CS2DO_ICON_PATHS.checkNodes} />
    </svg>
  );
}

interface CS2DOLogoProps {
  size?: "xs" | "sm" | "md";
  variant?: "default" | "inverted";
  surfaceColor?: string;
  className?: string;
}

export function CS2DOLogo({
  size = "md",
  variant = "default",
  className,
}: CS2DOLogoProps) {
  const logoClass =
    className ??
    (size === "xs"
      ? "h-[21px] w-auto shrink-0"
      : size === "sm"
        ? "h-[26px] w-auto shrink-0"
        : "h-[22px] w-auto shrink-0 sm:h-[31px]");

  const primaryFill =
    variant === "inverted"
      ? "#FDE8E8"
      : "var(--cs2do-logo-primary, #7B1113)";
  const accentFill =
    variant === "inverted"
      ? "#6EE7B7"
      : "var(--cs2do-logo-accent, #0F5132)";
  const inkFill =
    variant === "inverted"
      ? "#FFFFFF"
      : "var(--cs2do-logo-ink, #171B1F)";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={CS2DO_LOCKUP_VIEWBOX}
      fill="none"
      role="img"
      aria-label="CS2DO"
      className={logoClass}
    >
      {CS2DO_LOCKUP_PATHS.braces.map((d, index) => (
        <path key={`brace-${index}`} d={d} fill={primaryFill} />
      ))}
      <path d={CS2DO_LOCKUP_PATHS.checkNodes} fill={accentFill} />
      {CS2DO_LOCKUP_PATHS.cs.map((d, index) => (
        <path
          key={`cs-${index}`}
          d={d}
          fill={inkFill}
          fillRule="evenodd"
          clipRule="evenodd"
        />
      ))}
      <path d={CS2DO_LOCKUP_PATHS.two} fill={primaryFill} />
      {CS2DO_LOCKUP_PATHS.doLetters.map((d, index) => (
        <path
          key={`do-${index}`}
          d={d}
          fill={inkFill}
          fillRule="evenodd"
          clipRule="evenodd"
        />
      ))}
      {CS2DO_LOCKUP_PATHS.pixels.map((pixel, index) => (
        <rect
          key={`pixel-${index}`}
          x={pixel.x}
          y={pixel.y}
          width={pixel.width}
          height={pixel.height}
          fill={accentFill}
        />
      ))}
    </svg>
  );
}
