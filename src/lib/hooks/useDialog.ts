"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useBackToClose } from "@/lib/hooks/useBackToClose";

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface DialogOptions {
  isBusy?: boolean;
  pageCanScroll?: boolean;
}

/**
 * Shared behaviour for pop-ups: Back and Escape close the top one, Tab stays
 * inside it, and focus returns to where it was once it closes.
 *
 * Attach the returned ref to the `role="dialog"` element and give it
 * `tabIndex={-1}`. Mark a control with `data-autofocus` to focus it first.
 */
export function useDialog<T extends HTMLElement>(
  open: boolean,
  onClose: () => void,
  { isBusy = false, pageCanScroll = false }: DialogOptions = {}
): RefObject<T | null> {
  const dialogRef = useRef<T>(null);

  useBackToClose(open, onClose, {
    isBusy,
    pageCanScroll,
    onKeyDown: (event) => {
      if (event.defaultPrevented) return;

      if (event.key === "Escape") {
        event.preventDefault();
        if (!isBusy) onClose();
        return;
      }
      const dialog = dialogRef.current;
      if (event.key !== "Tab" || !dialog) return;

      const items = Array.from(
        dialog.querySelectorAll<HTMLElement>(TABBABLE)
      ).filter((el) => el.getClientRects().length > 0);
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = !dialog.contains(active);
      if (event.shiftKey && (outside || active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault();
        first.focus();
      }
    },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const opener = document.activeElement;
    const target =
      dialog.querySelector<HTMLElement>("[data-autofocus]") ?? dialog;
    target.focus({ preventScroll: true });

    return () => {
      const active = document.activeElement;
      const focusIsFree =
        !active || active === document.body || dialog.contains(active);
      if (focusIsFree && opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return dialogRef;
}
