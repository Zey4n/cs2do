"use client";

import { useCallback, useEffect, useRef } from "react";
import { subscribeToBoardSync } from "@/lib/supabase/realtime";

const MIN_GAP_MS = 5_000;
const INTERVAL_MS = 30_000;

/**
 * Calls `refresh` when someone else changes the board, when the tab is opened
 * again, and every 30s while it is visible. Returns a function that tells other
 * open pages about a change made here.
 */
export function useLiveRefresh(
  enabled: boolean,
  refresh: () => void
): () => void {
  const refreshRef = useRef(refresh);
  const announceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;

    let lastRefreshAt = Date.now();
    let debounceId: number | undefined;
    const run = () => {
      lastRefreshAt = Date.now();
      refreshRef.current();
    };
    const runIfVisible = () => {
      if (!document.hidden && Date.now() - lastRefreshAt >= MIN_GAP_MS) run();
    };

    const subscription = subscribeToBoardSync(() => {
      window.clearTimeout(debounceId);
      debounceId = window.setTimeout(run, 150);
    });
    announceRef.current = subscription.broadcastChange;

    const intervalId = window.setInterval(runIfVisible, INTERVAL_MS);
    document.addEventListener("visibilitychange", runIfVisible);
    window.addEventListener("focus", runIfVisible);
    window.addEventListener("online", runIfVisible);

    return () => {
      announceRef.current = null;
      window.clearTimeout(debounceId);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", runIfVisible);
      window.removeEventListener("focus", runIfVisible);
      window.removeEventListener("online", runIfVisible);
      subscription.unsubscribe();
    };
  }, [enabled]);

  return useCallback(() => announceRef.current?.(), []);
}
