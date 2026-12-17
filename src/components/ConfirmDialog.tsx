"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "motion/react";
import { AlertTriangle, Clock } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  details?: ReactNode;
  confirmLabel?: string;
  loadingLabel?: string;
  cancelLabel?: string;
  countdownSeconds?: number;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  title,
  description,
  details,
  confirmLabel = "Delete",
  loadingLabel = "Deleting...",
  cancelLabel = "Cancel",
  countdownSeconds = 0,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [remaining, setRemaining] = useState(countdownSeconds);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setRemaining(countdownSeconds);
      return;
    }

    setRemaining(countdownSeconds);
    if (countdownSeconds <= 0) return;

    const intervalId = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [open, countdownSeconds]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (!busy) onCancel();
      }
    };
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [open, busy, onCancel]);

  if (!mounted) return null;

  const isLocked = countdownSeconds > 0 && remaining > 0;
  const disabled = busy || isLocked;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={() => {
              if (!busy) onCancel();
            }}
            className="fixed inset-0 bg-[#171B1F]/40"
            aria-hidden="true"
          />

          <m.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 440, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-md rounded-[6px] border border-[#E1DDD3] bg-[#FFFFFF] p-5"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#E8CDCC] bg-[#FDF1F1] text-[#7B1113]"
              >
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id={titleId}
                  className="font-serif-display text-lg font-semibold leading-snug text-[#171B1F]"
                >
                  {title}
                </h2>
              </div>
            </div>

            {details && (
              <div className="mt-3 rounded-[4px] border border-[#E1DDD3] bg-[#F8F6F1] px-3 py-2 text-xs">
                {details}
              </div>
            )}

            <p className="mt-3 text-xs leading-relaxed text-[#5A626A]">
              {description}
            </p>

            {countdownSeconds > 0 && isLocked && (
              <div className="mt-3 space-y-1.5 rounded-[4px] border border-[#E8CDCC] bg-[#FDF1F1] px-3 py-2">
                <div className="flex items-center justify-between gap-2 text-[11.5px] font-medium text-[#7B1113]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Safety cooldown active</span>
                  </span>
                  <span className="font-mono-tabular font-semibold">
                    {remaining}s
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-[#E8CDCC]">
                  <m.div
                    className="h-full origin-left bg-[#7B1113]"
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{
                      duration: countdownSeconds,
                      ease: "linear",
                    }}
                  />
                </div>
              </div>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#171B1F] transition-colors hover:bg-[#F3F0E8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={onConfirm}
                className="rounded-[4px] bg-[#7B1113] px-3.5 py-2 font-mono-tabular text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#610D0F] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy
                  ? loadingLabel
                  : isLocked
                  ? `${confirmLabel} (${remaining}s)`
                  : confirmLabel}
              </button>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
