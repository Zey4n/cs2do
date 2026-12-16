"use client";

import { useEffect, useState } from "react";
import { MANILA_TZ } from "@/lib/filters";

interface ManilaDateplateState {
  greeting: string;
  dateLine: string;
  timeLine: string;
}

function getManilaClockState(now: Date): ManilaDateplateState {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    hour: "numeric",
    hour12: false,
  }).format(now);
  const hour = Number(hourStr) % 24;
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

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
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);

  return {
    greeting,
    dateLine: `Today is ${monthDay}, ${weekday}`,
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
      className="w-full rounded-[6px] border border-[#E8CDCC] border-l-[3px] border-l-[#7B1113] bg-[#FDF1F1] px-4 py-3 sm:px-5 sm:py-3.5"
    >
      <div className="flex flex-col gap-0.5">
        {trimmedName && (
          <p className="text-xs font-medium tracking-wide text-[#7B1113]">
            {state ? `${state.greeting}, ${trimmedName}` : `Hello, ${trimmedName}`}
          </p>
        )}
        <p className="font-serif-display text-[19px] font-semibold italic leading-snug tracking-tight text-[#171B1F] sm:text-[21px]">
          {state?.dateLine ?? "Today is …"}
        </p>
        <p className="mt-0.5 inline-flex items-center gap-2 font-mono-tabular text-[12.5px] font-medium text-[#5A626A] sm:text-[13px]">
          <span
            aria-hidden="true"
            className="cs2do-pulse-dot inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F5132]"
          />
          <span>{state?.timeLine ?? "Syncing PHT clock…"}</span>
        </p>
      </div>
    </div>
  );
}
