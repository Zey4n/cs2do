"use client";

import { useLayoutEffect, useRef } from "react";
import { openOverlay } from "@/lib/overlay-stack";

interface BackToCloseOptions {
  isBusy?: boolean;
  pageCanScroll?: boolean;
  onKeyDown?: (event: KeyboardEvent) => void;
}

/**
 * Lets the browser or phone Back button close an open pop-up instead of
 * leaving the page.
 *
 * Uses a layout effect so the history entry is added before useBodyScrollLock
 * pins the page, which keeps the saved scroll position correct.
 */
export function useBackToClose(
  open: boolean,
  onClose: () => void,
  { isBusy = false, pageCanScroll = false, onKeyDown }: BackToCloseOptions = {}
): void {
  const latestRef = useRef({ onClose, isBusy, onKeyDown });
  useLayoutEffect(() => {
    latestRef.current = { onClose, isBusy, onKeyDown };
  });

  const handlesKeys = Boolean(onKeyDown);
  useLayoutEffect(() => {
    if (!open) return;
    return openOverlay({
      onClose: () => latestRef.current.onClose(),
      isBusy: () => latestRef.current.isBusy,
      pageCanScroll,
      onKeyDown: handlesKeys
        ? (event) => latestRef.current.onKeyDown?.(event)
        : undefined,
    });
  }, [open, pageCanScroll, handlesKeys]);
}
