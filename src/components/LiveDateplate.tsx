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
    dateLine: `${weekday}, ${monthDay}`,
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
      aria-label="Greeting and Philippine Standard Time"
      className="w-full rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] px-4 py-3.5 sm:px-5 sm:py-4"
    >
      <p className="font-serif-display text-[21px] font-semibold leading-snug tracking-[-0.015em] text-[#171B1F] sm:text-[23px]">
        {trimmedName ? `Hello, ${trimmedName}!` : "Welcome to CS2DO!"}
      </p>

      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-tabular text-[12px] sm:text-[12.5px]">
        <span className="font-medium text-[#5A626A]">
          {state ? state.dateLine : "Loading date…"}
        </span>
        <span className="text-[#CFC9BC]" aria-hidden="true">
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#5A626A]">
          <span
            aria-hidden="true"
            className="cs2do-pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-[#0F5132]"
          />
          <span>{state ? state.timeLine : "— PHT"}</span>
        </span>
      </div>
    </div>
  );
}
