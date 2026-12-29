"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";

const RETRY_DELAY_MS = 1500;

/**
 * Loads the animation engine after the page can already be tapped. Retries,
 * because pop-ups stay off-screen until it arrives.
 */
async function loadMotionFeatures() {
  for (;;) {
    try {
      return (await import("@/lib/motion-features")).default;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

/**
 * Provides Motion layout/spring primitives across the app.
 * reducedMotion="never" keeps animations active even if OS animation effects are off.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures}>
      <MotionConfig
        reducedMotion="never"
        transition={{ type: "spring", stiffness: 440, damping: 34, mass: 0.75 }}
      >
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
