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
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);

  return {
    greeting,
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
      className="w-full rounded-[6px] border border-[#E8CDCC] border-l-[3px] border-l-[#7B1113] bg-[#FDF1F1] px-4 py-3.5 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col gap-1">
        {trimmedName && (
          <p className="text-[13px] font-medium leading-snug text-[#7B1113]">
            {state ? `${state.greeting}, ${trimmedName}` : `Hello, ${trimmedName}`}
          </p>
        )}
        <p className="font-serif-display text-[20px] font-semibold italic leading-snug tracking-[-0.015em] text-[#171B1F] sm:text-[22px]">
          {state ? (
            <>
              <span>{state.dateLine}</span>
              <span
                className="mx-1.5 font-normal not-italic text-[#9B6B6B]"
                aria-hidden="true"
              >
                —
              </span>
              <span className="whitespace-nowrap tabular-nums">
                it&rsquo;s{" "}
                <span className="text-[#7B1113]">{state.timeLine}</span>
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
