"use client";

import { useEffect, useState } from "react";
import { MANILA_TZ } from "@/lib/filters";

interface ManilaDateplateState {
  dateLine: string;
  timeLine: string;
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
    dateLine: `Today is ${weekday}, ${monthDay}`,
    timeLine: `${timePart} PHT`,
  };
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
      className="cs2do-glass-subtle w-full rounded-[6px] border border-accent-hairline border-l-[3px] border-l-accent bg-[var(--cs2do-dateplate-bg)] px-4 py-3.5 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col gap-1">
        {trimmedName && (
          <p className="text-[13px] font-medium leading-snug text-accent">
            Hello, {trimmedName}!
          </p>
        )}
        <p
          suppressHydrationWarning
          className="font-serif-display text-[20px] font-semibold italic leading-snug tracking-[-0.015em] text-ink sm:text-[22px]"
        >
          {state ? (
            <>
              <span>{state.dateLine}</span>
              <span
                className="mx-1.5 font-normal not-italic text-[var(--cs2do-maroon-muted)]"
                aria-hidden="true"
              >
                —
              </span>
              <span className="whitespace-nowrap tabular-nums" suppressHydrationWarning>
                it&rsquo;s{" "}
                <span className="text-clock" suppressHydrationWarning>
                  {state.timeLine}
                </span>
              </span>
            </>
          ) : (
            "Today is …"
          )}
        </p>
      </div>
    </div>
  );
}
