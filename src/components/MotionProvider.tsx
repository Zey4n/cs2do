"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig, domMax } from "motion/react";

/**
 * Provides Motion layout/spring primitives across the app.
 * reducedMotion="never" keeps animations active even if OS animation effects are off.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax}>
      <MotionConfig
        reducedMotion="never"
        transition={{ type: "spring", stiffness: 440, damping: 34, mass: 0.75 }}
      >
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
