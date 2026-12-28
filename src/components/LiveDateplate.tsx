"use client";

import { useEffect, useState } from "react";
import { MANILA_TZ } from "@/lib/filters";

interface ManilaDateplateState {
  monthDay: string;
  weekday: string;
  time: string;
}

const MANILA_MONTH_DAY_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  month: "long",
  day: "numeric",
});

const MANILA_WEEKDAY_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  weekday: "long",
});

const MANILA_TIME_PART_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: MANILA_TZ,
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

function getManilaClockState(now: Date): ManilaDateplateState {
  const monthDay = MANILA_MONTH_DAY_FMT.format(now);
  const weekday = MANILA_WEEKDAY_FMT.format(now);
  const timePart = MANILA_TIME_PART_FMT.format(now);

  return {
    monthDay,
    weekday,
    time: timePart,
  };
}

/**
 * Besley's tabular 0 and 6 are narrower than its other digits, so each digit
 * gets a fixed-width slot. Otherwise the clock shifts as the seconds change.
 */
function ClockDigits({ time }: { time: string }) {
  return (
    <>
      <span className="sr-only">{time}</span>
      <span aria-hidden="true">
        {Array.from(time, (char, index) =>
          /\d/.test(char) ? (
            <span key={index} className="inline-block w-[0.68em] text-center">
              {char}
            </span>
          ) : (
            char
          )
        )}
      </span>
    </>
  );
}

export function LiveDateplate({
  greetingName,
  initialNowIso,
}: {
  greetingName?: string | null;
  initialNowIso?: string;
}) {
  const [state, setState] = useState<ManilaDateplateState | null>(() => {
    if (!initialNowIso) return null;
    const parsed = new Date(initialNowIso);
    return Number.isNaN(parsed.getTime()) ? null : getManilaClockState(parsed);
  });

  useEffect(() => {
    let intervalId: number | null = null;
    const tick = () => setState(getManilaClockState(new Date()));

    const startClock = () => {
      if (intervalId !== null || document.hidden) return;
      tick();
      intervalId = window.setInterval(tick, 1000);
    };

    const stopClock = () => {
      if (intervalId === null) return;
      window.clearInterval(intervalId);
      intervalId = null;
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopClock();
      } else {
        startClock();
      }
    };

    startClock();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      stopClock();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const trimmedName = greetingName?.trim();

  return (
    <div
      aria-label="Current Philippine Standard Time"
      className="w-full py-2 sm:py-3"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-2 text-center sm:gap-2.5">
        {trimmedName && (
          <p className="font-serif-display text-[13px] font-medium leading-snug tracking-[-0.01em] text-forest sm:text-[14px]">
            Hello, {trimmedName}!
          </p>
        )}
        <div
          suppressHydrationWarning
          className="grid w-full grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-x-3 sm:gap-x-7"
        >
          <span
            suppressHydrationWarning
            className="font-serif-display justify-self-end whitespace-nowrap text-[15px] font-semibold tracking-[-0.01em] text-ink sm:text-[22px]"
          >
            {state ? state.monthDay : "—"}
          </span>
          <span
            aria-hidden="true"
            className="h-3.5 w-px bg-hairline-strong sm:h-4"
          />
          <span
            suppressHydrationWarning
            className="font-serif-display justify-self-center whitespace-nowrap text-[15px] font-medium tracking-[-0.01em] text-ink/80 sm:text-[22px]"
          >
            {state ? state.weekday : "—"}
          </span>
          <span
            aria-hidden="true"
            className="h-3.5 w-px bg-hairline-strong sm:h-4"
          />
          <span
            suppressHydrationWarning
            className="font-serif-display justify-self-start whitespace-nowrap text-[15px] font-semibold tracking-[-0.01em] text-clock tabular-nums sm:text-[22px]"
          >
            {state ? <ClockDigits time={state.time} /> : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}
