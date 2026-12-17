"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, ClipboardCopy, X } from "lucide-react";
import { LedgerSelect } from "@/components/LedgerSelect";
import { formatDeadlineDateSummary } from "@/lib/filters";
import {
  filterDeadlinesByTimeframe,
  formatForGc,
  getManilaGreeting,
} from "@/lib/gc-formatter";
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
  initialTrackTab: GcTrackScope;
  onClose: () => void;
  onCopiedToast: (msg: string) => void;
}

export function CopyForGcDrawer({
  open,
  deadlines,
  courses,
  initialTrackTab,
  onClose,
  onCopiedToast,
}: CopyForGcDrawerProps) {
  const [trackScope, setTrackScope] = useState<GcTrackScope>(initialTrackTab);
  const [timeframe, setTimeframe] = useState<GcTimeframe>("all_upcoming");
  const [style, setStyle] = useState<"steph" | "plain">("steph");
  const [includeHolidays, setIncludeHolidays] = useState(false);
  const [includeUpmCalendar, setIncludeUpmCalendar] = useState(false);
  const [annotateTracks, setAnnotateTracks] = useState(true);
  const [greeting, setGreeting] = useState(() => getManilaGreeting());
  const [signOff, setSignOff] = useState("Thank you!");
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<Date>(() => new Date());
  const [justCopied, setJustCopied] = useState(false);

  const courseById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  useEffect(() => {
    if (open) {
      setTrackScope(initialTrackTab);
      setCustomDraft(null);
      setGeneratedAt(new Date());
      setJustCopied(false);
    }
  }, [open, initialTrackTab]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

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

  const selectedItems = useMemo(
    () => candidateItems.filter((d) => !excludedIds.has(d.id)),
    [candidateItems, excludedIds]
  );

  const generatedText = useMemo(
    () =>
      formatForGc(selectedItems, courses, {
        style,
        trackScope,
        includeHolidays,
        includeUpmCalendar,
        greeting,
        signOff,
        annotateTracksInCombined: annotateTracks,
        siteUrl: "https://cs2do.vercel.app",
        generatedAt,
      }),
    [
      selectedItems,
      courses,
      style,
      trackScope,
      includeHolidays,
      includeUpmCalendar,
      greeting,
      signOff,
      annotateTracks,
      generatedAt,
    ]
  );

  const previewText = customDraft ?? generatedText;

  const toggleItem = (id: string) => {
    setCustomDraft(null);
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async () => {
    try {
      let textToCopy = previewText;
      if (customDraft === null) {
        const now = new Date();
        setGeneratedAt(now);
        textToCopy = formatForGc(selectedItems, courses, {
          style,
          trackScope,
          includeHolidays,
          includeUpmCalendar,
          greeting,
          signOff,
          annotateTracksInCombined: annotateTracks,
          siteUrl: "https://cs2do.vercel.app",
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
        <div className="fixed inset-0 z-50 flex justify-end">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 bg-[#171B1F]/30"
            aria-hidden="true"
          />

          <m.aside
            role="dialog"
            aria-modal="true"
            aria-label="Copy for Announcement"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#E1DDD3] bg-[#FFFFFF]"
          >
            <div className="flex items-center justify-between border-b border-[#E1DDD3] bg-[#FAF8F4] px-5 py-4">
              <div>
                <h2 className="font-serif-display text-lg font-semibold text-[#171B1F]">
                  Copy for Announcement
                </h2>
                <p className="text-xs text-[#5A626A]">
                  Messenger-ready update with squared course codes &amp; UPM calendar divider
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] text-[#5A626A] transition-colors hover:bg-[#F3F0E8] hover:text-[#171B1F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Controls */}
              <div className="grid gap-3 rounded-[6px] border border-[#E1DDD3] bg-[#F8F6F1] p-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="gc-track-scope"
                    className="block text-xs font-medium text-[#5A626A]"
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
                        { value: "all", label: "Combined (StatComp + HI)" },
                        { value: "statcomp", label: "StatComp + Shared" },
                        { value: "hi", label: "HI + Shared" },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="gc-timeframe"
                    className="block text-xs font-medium text-[#5A626A]"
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
                    className="block text-xs font-medium text-[#5A626A]"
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
                        { value: "steph", label: "Steph GC Format (🄲🄼🅂🄲)" },
                        { value: "plain", label: "Clean Plain Text" },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5A626A]">
                    Greeting
                  </label>
                  <input
                    type="text"
                    value={greeting}
                    onChange={(e) => {
                      setCustomDraft(null);
                      setGreeting(e.target.value);
                    }}
                    className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5A626A]">
                    Sign-off
                  </label>
                  <input
                    type="text"
                    value={signOff}
                    onChange={(e) => {
                      setCustomDraft(null);
                      setSignOff(e.target.value);
                    }}
                    className="mt-1 w-full rounded-[4px] border border-[#E1DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#171B1F] focus:border-[#7B1113] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col justify-end gap-1.5 text-xs text-[#171B1F]">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={includeUpmCalendar}
                      onChange={(e) => {
                        setCustomDraft(null);
                        setIncludeUpmCalendar(e.target.checked);
                      }}
                      className="accent-[#0F5132]"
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
                      className="accent-[#0F5132]"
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
                        className="accent-[#7B1113]"
                      />
                      Tag [StatComp] / [HI]
                    </label>
                  )}
                </div>
              </div>

              {/* Item Selector */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#171B1F]">
                    Included items ({selectedItems.length} of{" "}
                    {candidateItems.length})
                  </h3>
                  {excludedIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setExcludedIds(new Set());
                        setCustomDraft(null);
                      }}
                      className="text-xs font-medium text-[#7B1113] hover:underline"
                    >
                      Select all
                    </button>
                  )}
                </div>
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-[4px] border border-[#E1DDD3] bg-[#FAF8F4] p-2">
                  {candidateItems.length === 0 ? (
                    <p className="p-2 text-xs text-[#5A626A]">
                      {!includeUpmCalendar && !includeHolidays
                        ? "No upcoming exams or deadlines match this timeframe and track."
                        : "No upcoming items match this timeframe and track."}
                    </p>
                  ) : (
                    candidateItems.map((item) => {
                      const course = item.course_id
                        ? courseById.get(item.course_id)
                        : null;
                      const checked = !excludedIds.has(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex cursor-pointer items-center justify-between gap-2 rounded-[4px] px-2 py-1 text-xs transition-colors hover:bg-[#F3F0E8]"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(item.id)}
                              className="accent-[#7B1113]"
                            />
                            <span className="truncate font-medium text-[#171B1F]">
                              {course ? `${course.code}: ` : "UPM: "}
                              {item.title}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono-tabular text-[11px] text-[#5A626A]">
                            {formatDeadlineDateSummary(item)}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Editable Preview */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#171B1F]">
                    Live message preview (editable before copying)
                  </label>
                  {customDraft !== null && (
                    <button
                      type="button"
                      onClick={() => setCustomDraft(null)}
                      className="text-xs font-medium text-[#7B1113] hover:underline"
                    >
                      Reset to auto-generated
                    </button>
                  )}
                </div>
                <textarea
                  rows={13}
                  value={previewText}
                  onChange={(e) => setCustomDraft(e.target.value)}
                  className="mt-1.5 w-full rounded-[4px] border border-[#E1DDD3] bg-[#F8F6F1] p-3 text-sm leading-relaxed text-[#171B1F] transition-colors focus:border-[#7B1113] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-[#E1DDD3] bg-[#FAF8F4] px-5 py-3.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#7B1113] px-4 py-2 text-[13px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#610D0F]"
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
