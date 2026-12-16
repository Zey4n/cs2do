interface CS2DOIconProps {
  className?: string;
  surfaceColor?: string;
}

export function CS2DOIcon({
  className = "h-8 w-8",
  surfaceColor = "#F8F6F1",
}: CS2DOIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Calendar rounded maroon body */}
      <rect x="5" y="10" width="46" height="44" rx="8" fill="#7B1113" />
      {/* White calendar sheet */}
      <rect x="9.5" y="23" width="37" height="26.5" rx="3" fill="#FFFFFF" />

      {/* Top binding ring cutouts + pins */}
      <rect
        x="13.5"
        y="3"
        width="9"
        height="14"
        rx="4.5"
        fill={surfaceColor}
      />
      <rect x="15.5" y="4.5" width="5" height="11" rx="2.5" fill="#7B1113" />
      <rect
        x="33.5"
        y="3"
        width="9"
        height="14"
        rx="4.5"
        fill={surfaceColor}
      />
      <rect x="35.5" y="4.5" width="5" height="11" rx="2.5" fill="#7B1113" />

      {/* 2x2 warm taupe calendar grid tiles */}
      <rect x="14.5" y="28" width="7" height="7" rx="1.6" fill="#C9C1B3" />
      <rect x="24.5" y="28" width="7" height="7" rx="1.6" fill="#C9C1B3" />
      <rect x="14.5" y="37.5" width="7" height="7" rx="1.6" fill="#C9C1B3" />
      <rect x="24.5" y="37.5" width="7" height="7" rx="1.6" fill="#C9C1B3" />

      {/* Separation halo + checkmark badge */}
      <circle cx="46" cy="46" r="15.5" fill={surfaceColor} />
      <circle cx="46" cy="46" r="13" fill="#7B1113" />
      <path
        d="M40.5 46.2 L44.3 50 L52 42.3"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface CS2DOLogoProps {
  size?: "sm" | "md";
  surfaceColor?: string;
}

export function CS2DOLogo({
  size = "md",
  surfaceColor = "#F8F6F1",
}: CS2DOLogoProps) {
  const iconClass =
    size === "sm"
      ? "h-7 w-7 shrink-0"
      : "h-6 w-6 shrink-0 sm:h-8 sm:w-8";
  const textClass =
    size === "sm"
      ? "text-[19px] font-extrabold tracking-[-0.03em] leading-none"
      : "text-[17px] font-extrabold tracking-[-0.03em] leading-none sm:text-[22px]";
  const gapClass = size === "sm" ? "gap-2" : "gap-1.5 sm:gap-2";

  return (
    <span className={`inline-flex items-center ${gapClass}`}>
      <CS2DOIcon className={iconClass} surfaceColor={surfaceColor} />
      <span className={`font-sans ${textClass}`}>
        <span className="text-[#1D1D24]">CS</span>
        <span className="text-[#7B1113]">2</span>
        <span className="text-[#1D1D24]">DO</span>
      </span>
    </span>
  );
}
