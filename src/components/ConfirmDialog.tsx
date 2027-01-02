"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "motion/react";
import { AlertTriangle } from "lucide-react";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useDialog } from "@/lib/hooks/useDialog";
import { POPUP_EXIT } from "@/lib/motion";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  details?: ReactNode;
  /** Extra fields shown under the description. */
  children?: ReactNode;
  confirmDisabled?: boolean;
  confirmLabel?: string;
  loadingLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  title,
  description,
  details,
  children,
  confirmDisabled = false,
  confirmLabel = "Delete",
  loadingLabel = "Deleting...",
  cancelLabel = "Cancel",
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  const dialogRef = useDialog<HTMLDivElement>(open && mounted, onCancel, {
    isBusy: busy,
  });
  useBodyScrollLock(open);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const disabled = busy || confirmDisabled;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-[70] flex items-center justify-center overscroll-none p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={() => {
              if (!busy) onCancel();
            }}
            className="fixed inset-0 touch-none bg-[var(--cs2do-backdrop)]"
            aria-hidden="true"
          />

          <m.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98, transition: POPUP_EXIT }}
            transition={{ type: "spring", stiffness: 440, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-md rounded-[6px] border border-hairline bg-surface-solid p-5"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-accent-hairline bg-accent-tint text-accent"
              >
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id={titleId}
                  className="font-serif-display text-lg font-semibold leading-snug text-ink"
                >
                  {title}
                </h2>
              </div>
            </div>

            {details && (
              <div className="mt-3 rounded-[4px] border border-hairline bg-canvas px-3 py-2 text-xs">
                {details}
              </div>
            )}

            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              {description}
            </p>

            {children && <div className="mt-3">{children}</div>}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                data-autofocus
                disabled={busy}
                onClick={onCancel}
                className="rounded-[4px] border border-hairline bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={onConfirm}
                className="rounded-[4px] bg-accent px-3.5 py-2 font-mono-tabular text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? loadingLabel : confirmLabel}
              </button>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
