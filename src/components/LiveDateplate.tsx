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
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          {trimmedName && (
            <p className="text-xs font-medium tracking-wide text-[#7B1113]">
              {state ? `${state.greeting}, ${trimmedName}` : `Hello, ${trimmedName}`}
            </p>
          )}
          <p className="font-serif-display text-[18px] font-semibold italic leading-snug tracking-tight text-[#171B1F] sm:text-[20px]">
            {state?.dateLine ?? "Today is …"}
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-[4px] border border-[#E8CDCC] bg-[#FFFFFF]/85 px-2.5 py-1 font-mono-tabular text-[12.5px] font-medium text-[#171B1F] sm:text-[13px]">
          <span
            aria-hidden="true"
            className="cs2do-pulse-dot inline-block h-2 w-2 shrink-0 rounded-full bg-[#0F5132]"
          />
          <span>{state?.timeLine ?? "Syncing PHT clock…"}</span>
        </div>
      </div>
    </div>
  );
}
