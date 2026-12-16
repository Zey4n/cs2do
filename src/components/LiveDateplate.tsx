"use client";

import { useEffect, useState } from "react";
import { MANILA_TZ } from "@/lib/filters";

function formatManilaDateplate(now: Date): string {
  const datePart = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(now);

  const timePart = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);

  return `${datePart} · ${timePart} PHT`;
}

export function LiveDateplate({ compact = false }: { compact?: boolean }) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setLabel(formatManilaDateplate(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-label="Current Philippine Standard Time"
      className={`inline-flex items-center gap-2 rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] font-mono-tabular text-[#171B1F] ${
        compact ? "w-full justify-between px-3 py-1.5 text-xs" : "px-3.5 py-2 text-[12.5px]"
      }`}
    >
      <span className="inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className="cs2do-pulse-dot inline-block h-2 w-2 shrink-0 rounded-full bg-[#0F5132]"
        />
        <span>{label ?? "Syncing PHT clock…"}</span>
      </span>
    </div>
  );
}
