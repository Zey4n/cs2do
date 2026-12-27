"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "motion/react";
import { Bell, CalendarClock, CalendarPlus } from "lucide-react";
import { COLOR_TOKEN_STYLES } from "@/lib/constants/curriculum";
import {
  formatNotificationRelativeTime,
  type NotificationItem,
} from "@/lib/notifications";
import type { PublicDeadline } from "@/types/cs2do";

interface NotificationCenterProps {
  items: NotificationItem[];
  unreadCount: number;
  seenAtIso: string | null;
  isLoggedIn: boolean;
  scopeLabel: string;
  referenceNow: Date;
  onOpenPanel: () => void;
  onSelectDeadline: (deadline: PublicDeadline) => void;
  onColoredHeader?: boolean;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function NotificationCenter({
  items,
  unreadCount,
  seenAtIso,
  isLoggedIn,
  scopeLabel,
  referenceNow,
  onOpenPanel,
  onSelectDeadline,
  onColoredHeader = false,
}: NotificationCenterProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [openedSeenCutoffMs, setOpenedSeenCutoffMs] = useState<number>(0);
  const [coords, setCoords] = useState<PopoverCoords>({
    top: 56,
    left: 16,
    width: 360,
    maxHeight: 420,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;

    const htmlEl = document.documentElement;
    const htmlStyle = getComputedStyle(htmlEl);
    const elWithZoom = el as HTMLElement & { currentCSSZoom?: number };
    const rawZoom =
      typeof elWithZoom.currentCSSZoom === "number" &&
      Number.isFinite(elWithZoom.currentCSSZoom) &&
      elWithZoom.currentCSSZoom > 0
        ? elWithZoom.currentCSSZoom
        : parseFloat(htmlStyle.zoom) ||
          parseFloat(htmlStyle.getPropertyValue("--cs2do-zoom")) ||
          1;
    const zoom = Number.isFinite(rawZoom) && rawZoom > 0 ? rawZoom : 1;

    const rawRect = el.getBoundingClientRect();
    const rectRight = rawRect.right / zoom;
    const rectBottom = rawRect.bottom / zoom;

    const viewportW = window.innerWidth / zoom;
    const viewportH = window.innerHeight / zoom;

    const gutter = 8;
    const width = Math.min(390, Math.max(260, viewportW - gutter * 2));
    const left = Math.max(
      gutter,
      Math.min(rectRight - width, viewportW - width - gutter)
    );
    const top = Math.max(gutter, rectBottom + 6);
    const maxHeight = Math.min(460, Math.max(220, viewportH - top - 12));

    setCoords({ top, left, width, maxHeight });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleResize = () => updatePosition();
    const handleScroll = (event: Event) => {
      if (
        popoverRef.current &&
        event.target instanceof Node &&
        popoverRef.current.contains(event.target)
      ) {
        return;
      }
      updatePosition();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [open, updatePosition]);

  const handleToggle = () => {
    if (open) {
      setOpen(false);
      return;
    }

    const parsed = seenAtIso ? Date.parse(seenAtIso) : 0;
    setOpenedSeenCutoffMs(Number.isFinite(parsed) ? parsed : 0);
    setOpen(true);
    onOpenPanel();
  };

  const sessionUnreadCount = useMemo(() => {
    if (!isLoggedIn) return 0;
    return items.filter((item) => item.timestampMs > openedSeenCutoffMs).length;
  }, [isLoggedIn, items, openedSeenCutoffMs]);

  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-label={
          isLoggedIn && unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Notifications"
        className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border transition-colors active:scale-[0.96] ${
          onColoredHeader
            ? open
              ? "border-white/40 bg-white/25 text-on-accent"
              : "border-white/25 bg-white/10 text-on-accent hover:border-white/40 hover:bg-white/20"
            : open
            ? "border-accent/40 bg-accent-tint text-accent"
            : "border-hairline bg-surface text-ink-muted hover:border-hairline-strong hover:bg-hover hover:text-ink"
        }`}
      >
        <Bell className="h-4 w-4" />
        {isLoggedIn && unreadCount > 0 && (
          <span
            aria-hidden="true"
            className={`absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono-tabular text-[10px] font-bold leading-none ring-2 ${
              onColoredHeader
                ? "bg-white text-accent ring-accent"
                : "bg-accent text-on-accent ring-[var(--cs2do-header-bg)]"
            }`}
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <m.div
                ref={popoverRef}
                role="dialog"
                aria-label="Notifications"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  maxHeight: coords.maxHeight,
                  zIndex: 50,
                }}
                className="cs2do-glass flex flex-col overflow-hidden rounded-[8px] border border-hairline-strong bg-surface shadow-xl"
              >
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-hairline px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-serif text-[15px] font-bold leading-tight text-ink">
                        Notifications
                      </h2>
                      {sessionUnreadCount > 0 && (
                        <span className="rounded-full bg-accent-tint px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold leading-none text-accent">
                          {sessionUnreadCount} new
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate font-mono-tabular text-[11px] text-ink-muted">
                      {scopeLabel}
                    </p>
                  </div>
                  <span className="shrink-0 pt-0.5 font-mono-tabular text-[10.5px] text-ink-muted">
                    Last 30 days
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                    <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-rail text-ink-muted">
                      <Bell className="h-4 w-4" />
                    </div>
                    <p className="text-[13px] font-semibold text-ink">
                      No recent updates
                    </p>
                    <p className="mt-1 max-w-[240px] text-[12px] leading-relaxed text-ink-muted">
                      New tasks and deadline changes in the last 30 days will
                      appear here.
                    </p>
                  </div>
                ) : (
                  <div className="min-h-0 flex-1 divide-y divide-hairline overflow-y-auto overscroll-contain">
                    {items.map((item) => {
                      const isUnread =
                        isLoggedIn && item.timestampMs > openedSeenCutoffMs;
                      const courseStyle = item.course
                        ? COLOR_TOKEN_STYLES[item.course.color_token]
                        : null;
                      const hasDiff =
                        item.kind === "schedule_updated" &&
                        Boolean(
                          item.scheduleChange?.from && item.scheduleChange?.to
                        );

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            onSelectDeadline(item.deadline);
                          }}
                          className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-hover active:bg-hover/80 ${
                            isUnread ? "bg-accent-tint/35" : ""
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] border ${
                              item.kind === "schedule_updated"
                                ? "border-accent-hairline bg-accent-tint text-accent"
                                : courseStyle
                                  ? `${courseStyle.badge}`
                                  : "border-forest-hairline bg-forest-tint text-forest"
                            }`}
                          >
                            {item.kind === "schedule_updated" ? (
                              <CalendarClock className="h-3.5 w-3.5" />
                            ) : (
                              <CalendarPlus className="h-3.5 w-3.5" />
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] leading-[1.4] text-ink">
                              <span className="font-semibold">
                                {item.actorName}
                              </span>{" "}
                              {item.kind === "added" ? (
                                <>
                                  added{" "}
                                  <span className="font-semibold">
                                    {item.targetLabel}
                                  </span>
                                </>
                              ) : hasDiff ? (
                                <>
                                  updated the {item.scheduleNoun} of{" "}
                                  <span className="font-semibold">
                                    {item.targetLabel}
                                  </span>{" "}
                                  from{" "}
                                  <span className="font-mono-tabular font-medium text-ink">
                                    {item.scheduleChange?.from}
                                  </span>{" "}
                                  to{" "}
                                  <span className="font-mono-tabular font-medium text-accent">
                                    {item.scheduleChange?.to}
                                  </span>
                                </>
                              ) : (
                                <>
                                  updated the {item.scheduleNoun} of{" "}
                                  <span className="font-semibold">
                                    {item.targetLabel}
                                  </span>
                                </>
                              )}
                            </p>

                            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono-tabular text-[11px] text-ink-muted">
                              <span className="inline-flex items-center gap-1">
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                    courseStyle ? courseStyle.dot : "bg-forest"
                                  }`}
                                />
                                <span>
                                  {item.course
                                    ? item.course.code
                                    : "UPM Calendar"}
                                </span>
                              </span>
                              {!hasDiff && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.currentDueSummary}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span>
                                {formatNotificationRelativeTime(
                                  item.timestamp,
                                  referenceNow
                                )}
                              </span>
                            </div>
                          </div>

                          {isUnread && (
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </m.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
