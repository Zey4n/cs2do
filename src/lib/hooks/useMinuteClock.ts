"use client";

import { useEffect, useState } from "react";

/**
 * Current time, refreshed right after every clock minute and whenever the tab
 * becomes visible again. Starts from the server time so hydration matches.
 */
export function useMinuteClock(initialNowIso?: string): Date {
  const [now, setNow] = useState<Date>(() =>
    initialNowIso ? new Date(initialNowIso) : new Date()
  );

  useEffect(() => {
    let timeoutId: number | undefined;

    const tick = () => {
      setNow(new Date());
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };

    tick();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return now;
}
