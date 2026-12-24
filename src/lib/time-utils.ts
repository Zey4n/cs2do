export type Meridiem = "AM" | "PM";

export interface ParsedTime12 {
  hour12: number;
  minute: number;
  period: Meridiem;
}

const TIME_24_RE = /^(\d{1,2}):(\d{2})$/;
const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseTime24(
  value: string,
  fallback = "23:59"
): ParsedTime12 {
  const match = value.trim().match(TIME_24_RE);
  if (!match) {
    if (value !== fallback) {
      return parseTime24(fallback, "23:59");
    }
    return { hour12: 11, minute: 59, period: "PM" };
  }

  const rawHour = Number(match[1]);
  const rawMinute = Number(match[2]);
  if (
    !Number.isInteger(rawHour) ||
    !Number.isInteger(rawMinute) ||
    rawHour < 0 ||
    rawHour > 23 ||
    rawMinute < 0 ||
    rawMinute > 59
  ) {
    if (value !== fallback) {
      return parseTime24(fallback, "23:59");
    }
    return { hour12: 11, minute: 59, period: "PM" };
  }

  const period: Meridiem = rawHour >= 12 ? "PM" : "AM";
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;

  return { hour12, minute: rawMinute, period };
}

export function formatTime24(
  hour12: number,
  minute: number,
  period: Meridiem
): string {
  const clampedHour12 = Math.min(12, Math.max(1, Math.round(hour12)));
  const clampedMinute = Math.min(59, Math.max(0, Math.round(minute)));

  let hour24 = clampedHour12 % 12;
  if (period === "PM") {
    hour24 += 12;
  }

  return `${String(hour24).padStart(2, "0")}:${String(clampedMinute).padStart(
    2,
    "0"
  )}`;
}

export function time24ToMinutes(value: string): number {
  const match = value.trim().match(TIME_24_RE);
  if (!match) return 0;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

export function addMinutesToTime24(
  startTime: string,
  deltaMinutes: number
): string {
  const total = Math.min(
    1439,
    Math.max(0, time24ToMinutes(startTime) + Math.round(deltaMinutes))
  );
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getDurationMinutes(startTime: string, endTime: string): number {
  return time24ToMinutes(endTime) - time24ToMinutes(startTime);
}

export function shiftManilaDateKey(
  baseDateKey: string,
  deltaDays: number
): string {
  const match = baseDateKey.trim().match(DATE_KEY_RE);
  if (!match) return baseDateKey;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
