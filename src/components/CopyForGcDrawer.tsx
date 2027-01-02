"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, ClipboardCopy, X } from "lucide-react";
import { LedgerSelect } from "@/components/LedgerSelect";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useDialog } from "@/lib/hooks/useDialog";
import {
  filterDeadlinesByTimeframe,
  formatForGc,
  getManilaGreeting,
} from "@/lib/gc-formatter";
import { getLinkForLook, pickRandomLook } from "@/lib/link-looks";
import { POPUP_EXIT } from "@/lib/motion";
import type {
  Course,
  GcTimeframe,
  GcTrackScope,
  PublicDeadline,
} from "@/types/cs2do";

interface CopyForGcDrawerProps {
  open: boolean;
  deadlines: PublicDeadline[];
  courses: Course[];
  initialTrackTab?: GcTrackScope;
  onClose: () => void;
  onCopiedToast: (msg: string) => void;
}

export function CopyForGcDrawer({
  open,
  deadlines,
  courses,
  initialTrackTab = "all",
  onClose,
  onCopiedToast,
}: CopyForGcDrawerProps) {
  const [trackScope, setTrackScope] = useState<GcTrackScope>(initialTrackTab);
  const [timeframe, setTimeframe] = useState<GcTimeframe>("all_upcoming");
  const [style, setStyle] = useState<"steph" | "plain">("steph");
  const [includeHolidays, setIncludeHolidays] = useState(false);
  const [includeUpmCalendar, setIncludeUpmCalendar] = useState(false);
  const [annotateTracks, setAnnotateTracks] = useState(true);
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<Date>(() => new Date());
  const [justCopied, setJustCopied] = useState(false);
  // Each announcement links to a random look, so the chat preview varies.
  const [siteUrl, setSiteUrl] = useState(() => getLinkForLook("classic"));

  const dialogRef = useDialog<HTMLElement>(open, onClose);
  useBodyScrollLock(open);

  useEffect(() => {
    if (open) {
      setTrackScope(initialTrackTab);
      setCustomDraft(null);
      setGeneratedAt(new Date());
      setSiteUrl(getLinkForLook(pickRandomLook()));
      setJustCopied(false);
    }
  }, [open, initialTrackTab]);

  const candidateItems = useMemo(() => {
    const byTime = filterDeadlinesByTimeframe(deadlines, timeframe);
    return byTime.filter((d) => {
      if (d.category === "holiday" && !includeHolidays) return false;
      if (
        (d.category === "academic" || d.category === "suspension") &&
        !includeUpmCalendar
      ) {
        return false;
      }
      if (trackScope === "all") return true;
      return d.track === trackScope || d.track === "both";
    });
  }, [
    deadlines,
    timeframe,
    includeHolidays,
    includeUpmCalendar,
    trackScope,
  ]);

  const generatedText = useMemo(
    () =>
      formatForGc(candidateItems, courses, {
        style,
        trackScope,
        includeHolidays,
        includeUpmCalendar,
        greeting: getManilaGreeting(generatedAt),
        signOff: "Thank you!",
        annotateTracksInCombined: annotateTracks,
        siteUrl,
        generatedAt,
      }),
    [
      candidateItems,
      courses,
      style,
      trackScope,
      includeHolidays,
      includeUpmCalendar,
      annotateTracks,
      generatedAt,
      siteUrl,
    ]
  );

  const previewText = customDraft ?? generatedText;

  const handleCopy = async () => {
    try {
      let textToCopy = previewText;
      if (customDraft === null) {
        const now = new Date();
        setGeneratedAt(now);
        textToCopy = formatForGc(candidateItems, courses, {
          style,
          trackScope,
          includeHolidays,
          includeUpmCalendar,
          greeting: getManilaGreeting(now),
          signOff: "Thank you!",
          annotateTracksInCombined: annotateTracks,
          siteUrl,
          generatedAt: now,
        });
      }
      await navigator.clipboard.writeText(textToCopy);
      setJustCopied(true);
      onCopiedToast("Copied announcement digest with live link & timestamp");
      setTimeout(() => setJustCopied(false), 2000);
    } catch {
      onCopiedToast("Clipboard blocked — copy directly from the preview box.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end overscroll-none">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 touch-none bg-[var(--cs2do-backdrop)]"
            aria-hidden="true"
          />

          <m.aside
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            aria-label="Copy for Announcement"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%", transition: POPUP_EXIT }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-hairline bg-surface-solid"
          >
            <div className="flex touch-none items-center justify-between border-b border-hairline bg-subtle px-5 py-4">
              <div>
                <h2 className="font-serif-display text-lg font-semibold text-ink">
                  Copy for Announcement
                </h2>
                <p className="text-xs text-ink-muted">
                  Messenger-ready update with squared course codes &amp; UPM calendar divider
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-surface text-ink-muted transition-colors hover:border-hairline-strong hover:bg-hover hover:text-ink active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
              {/* Controls */}
              <div className="space-y-3 rounded-[6px] border border-hairline bg-subtle p-3.5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="gc-track-scope"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Track scope
                    </label>
                    <div className="mt-1">
                      <LedgerSelect
                        id="gc-track-scope"
                        ariaLabel="Track scope"
                        size="sm"
                        value={trackScope}
                        onChange={(val) => {
                          setCustomDraft(null);
                          setTrackScope(val as GcTrackScope);
                        }}
                        options={[
                          { value: "all", label: "Both Tracks" },
                          { value: "hi", label: "Health Informatics" },
                          { value: "statcomp", label: "Statistical Computing" },
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="gc-timeframe"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Timeframe
                    </label>
                    <div className="mt-1">
                      <LedgerSelect
                        id="gc-timeframe"
                        ariaLabel="Timeframe"
                        size="sm"
                        value={timeframe}
                        onChange={(val) => {
                          setCustomDraft(null);
                          setTimeframe(val as GcTimeframe);
                        }}
                        options={[
                          { value: "all_upcoming", label: "All upcoming" },
                          { value: "next_7_days", label: "Next 7 days" },
                          { value: "next_14_days", label: "Next 14 days" },
                          { value: "this_month", label: "This month" },
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="gc-template-style"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Template style
                    </label>
                    <div className="mt-1">
                      <LedgerSelect
                        id="gc-template-style"
                        ariaLabel="Template style"
                        size="sm"
                        value={style}
                        onChange={(val) => {
                          setCustomDraft(null);
                          setStyle(val as "steph" | "plain");
                        }}
                        options={[
                          { value: "steph", label: "Stephany 📢" },
                          { value: "plain", label: "Clean Plain Text" },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hairline pt-2.5 text-xs text-ink">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={includeUpmCalendar}
                      onChange={(e) => {
                        setCustomDraft(null);
                        setIncludeUpmCalendar(e.target.checked);
                      }}
                      className="accent-[var(--cs2do-forest)]"
                    />
                    Include UPM Calendar
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={includeHolidays}
                      onChange={(e) => {
                        setCustomDraft(null);
                        setIncludeHolidays(e.target.checked);
                      }}
                      className="accent-[var(--cs2do-forest)]"
                    />
                    Include Holiday
                  </label>
                  {trackScope === "all" && (
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={annotateTracks}
                        onChange={(e) => {
                          setCustomDraft(null);
                          setAnnotateTracks(e.target.checked);
                        }}
                        className="accent-[var(--cs2do-maroon)]"
                      />
                      Tag [StatComp] / [HI]
                    </label>
                  )}
                </div>
              </div>

              {/* Editable Preview */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-ink">
                    Live message preview (editable before copying)
                  </label>
                  {customDraft !== null && (
                    <button
                      type="button"
                      onClick={() => setCustomDraft(null)}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Reset to auto-generated
                    </button>
                  )}
                </div>
                <textarea
                  rows={18}
                  value={previewText}
                  onChange={(e) => setCustomDraft(e.target.value)}
                  className="mt-1.5 w-full rounded-[4px] border border-hairline bg-subtle p-3 text-sm leading-relaxed text-ink transition-colors focus:border-accent focus:bg-surface-solid focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-hairline bg-subtle px-5 py-3.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent px-4 py-2 text-[13px] font-medium text-on-accent transition-colors hover:bg-accent-hover active:scale-[0.98]"
              >
                {justCopied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-4 w-4" />
                    <span>Copy to clipboard</span>
                  </>
                )}
              </button>
            </div>
          </m.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
