"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, m } from "motion/react";

/**
 * Forced-enabled top navigation progress bar for App Router transitions.
 * Fires immediately on internal anchor clicks and completes once route state settles.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [state, setState] = useState<"idle" | "loading" | "finishing">("idle");
  const prevRouteRef = useRef(routeKey);
  const finishTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      clearTimers();
      setState((curr) => (curr === "loading" ? "finishing" : "idle"));
      finishTimerRef.current = window.setTimeout(() => {
        setState("idle");
      }, 240);
    }
  }, [routeKey]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.pathname.startsWith("/auth/")) return;

      const targetKey = `${url.pathname}?${url.searchParams.toString()}`;
      if (targetKey === prevRouteRef.current) return;

      clearTimers();
      setState("loading");
      safetyTimerRef.current = window.setTimeout(() => {
        setState("idle");
      }, 8000);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      clearTimers();
    };
  }, []);

  return (
    <AnimatePresence>
      {state !== "idle" && (
        <m.div
          key="cs2do-route-progress"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: state === "finishing" ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: state === "finishing" ? 0.22 : 0.12 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-accent-hairline/60"
        >
          <m.div
            className="h-full origin-left bg-accent"
            initial={{ scaleX: 0.08 }}
            animate={{ scaleX: state === "finishing" ? 1 : 0.82 }}
            transition={{
              duration: state === "finishing" ? 0.16 : 1.4,
              ease: state === "finishing" ? [0.16, 1, 0.3, 1] : [0.12, 0.8, 0.2, 1],
            }}
          />
        </m.div>
      )}
    </AnimatePresence>
  );
}
