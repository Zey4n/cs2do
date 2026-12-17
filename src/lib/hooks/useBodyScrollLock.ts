"use client";

import { useEffect } from "react";

interface SavedBodyStyles {
  scrollY: number;
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyOverflow: string;
  bodyOverscroll: string;
  bodyPosition: string;
  bodyTop: string;
  bodyLeft: string;
  bodyRight: string;
  bodyWidth: string;
}

let activeLocks = 0;
let savedStyles: SavedBodyStyles | null = null;

function acquireBodyScrollLock() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  if (activeLocks === 0) {
    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const zoom = parseFloat(getComputedStyle(html).zoom || "1") || 1;

    savedStyles = {
      scrollY,
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
    };

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.top = `-${scrollY / zoom}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
  }

  activeLocks += 1;
}

function releaseBodyScrollLock() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (activeLocks <= 0) return;

  activeLocks -= 1;
  if (activeLocks === 0 && savedStyles) {
    const html = document.documentElement;
    const body = document.body;
    const {
      scrollY,
      htmlOverflow,
      htmlOverscroll,
      bodyOverflow,
      bodyOverscroll,
      bodyPosition,
      bodyTop,
      bodyLeft,
      bodyRight,
      bodyWidth,
    } = savedStyles;
    savedStyles = null;

    html.style.overflow = htmlOverflow;
    html.style.overscrollBehavior = htmlOverscroll;
    body.style.overflow = bodyOverflow;
    body.style.overscrollBehavior = bodyOverscroll;
    body.style.position = bodyPosition;
    body.style.top = bodyTop;
    body.style.left = bodyLeft;
    body.style.right = bodyRight;
    body.style.width = bodyWidth;
    window.scrollTo(0, scrollY);
  }
}

/**
 * Reference-counted body scroll lock for mobile drawers, side sheets, and modals.
 * Preserves scroll position under CSS `zoom` and supports stacked overlays safely.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    acquireBodyScrollLock();
    return () => {
      releaseBodyScrollLock();
    };
  }, [locked]);
}
