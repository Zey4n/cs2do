"use client";

import { useEffect, useState } from "react";
import { MANILA_TZ } from "@/lib/filters";

interface ManilaDateplateState {
  dateLine: string;
  timeLine: string;
}

function getManilaClockState(now: Date): ManilaDateplateState {
  const monthDay = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    month: "long",
    day: "numeric",
  }).format(now);

  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    weekday: "long",
  }).format(now);

  const timePart = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);

  return {
    dateLine: `Today is ${weekday}, ${monthDay}`,
    timeLine: `${timePart} PHT`,
  };
}

export function LiveDateplate({
  greetingName,
}: {
  greetingName?: string | null;
}) {
  const [state, setState] = useState<ManilaDateplateState | null>(null);

  useEffect(() => {
    const tick = () => setState(getManilaClockState(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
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
        <p className="font-serif-display text-[20px] font-semibold italic leading-snug tracking-[-0.015em] text-ink sm:text-[22px]">
          {state ? (
            <>
              <span>{state.dateLine}</span>
              <span
                className="mx-1.5 font-normal not-italic text-[var(--cs2do-maroon-muted)]"
                aria-hidden="true"
              >
                —
              </span>
              <span className="whitespace-nowrap tabular-nums">
                it&rsquo;s{" "}
                <span className="text-clock">{state.timeLine}</span>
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
