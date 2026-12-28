import { COLOR_TOKEN_STYLES, UPM_PILL_STYLE } from "@/lib/constants/curriculum";
import type { Course } from "@/types/cs2do";

interface CourseCodePillProps {
  course: Pick<Course, "code" | "color_token"> | null | undefined;
  /** Past or completed items drop their course color. */
  muted?: boolean;
  /** Shown when the item belongs to the UPM calendar instead of a course. */
  fallbackLabel?: string;
  className?: string;
}

export function CourseCodePill({
  course,
  muted = false,
  fallbackLabel = "UPM",
  className = "text-xs",
}: CourseCodePillProps) {
  const colorClass = muted
    ? "border-past-border bg-past-pill text-ink-muted"
    : course
    ? COLOR_TOKEN_STYLES[course.color_token].pill
    : UPM_PILL_STYLE;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[4px] border px-1.5 py-0.5 font-mono-tabular font-semibold leading-tight whitespace-nowrap ${colorClass} ${className}`}
    >
      {course ? course.code : fallbackLabel}
    </span>
  );
}
