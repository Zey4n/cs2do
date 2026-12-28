"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { useBackToClose } from "@/lib/hooks/useBackToClose";

export interface LedgerSelectOption {
  value: string;
  label: string;
  code?: string;
  sublabel?: string;
  dotClassName?: string;
  group?: string;
}

interface LedgerSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (nextValue: string) => void;
  options: LedgerSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  menuMinWidth?: number;
}

interface MenuCoords {
  top: number;
  bottom: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export function LedgerSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = "Select...",
  disabled = false,
  size = "md",
  className = "",
  menuMinWidth,
}: LedgerSelectProps) {
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [coords, setCoords] = useState<MenuCoords>({
    top: 0,
    bottom: 0,
    left: 0,
    width: 240,
    maxHeight: 288,
    openUpward: false,
  });

  useBackToClose(open, () => setOpen(false), { pageCanScroll: true });

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedIndex = useMemo(
    () => options.findIndex((o) => o.value === value),
    [options, value]
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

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
    const rectLeft = rawRect.left / zoom;
    const rectTop = rawRect.top / zoom;
    const rectBottom = rawRect.bottom / zoom;
    const rectWidth = rawRect.width / zoom;

    const viewportW = window.innerWidth / zoom;
    const viewportH = window.innerHeight / zoom;

    const gutter = 8;
    const gap = 4;

    const width = Math.min(
      Math.max(rectWidth, menuMinWidth ?? rectWidth),
      viewportW - gutter * 2
    );
    const left = Math.max(
      gutter,
      Math.min(rectLeft, viewportW - width - gutter)
    );

    const estimatedHeight = Math.min(
      288,
      Math.max(84, options.length * 40 + 16)
    );
    const spaceBelow = viewportH - rectBottom - gutter - gap;
    const spaceAbove = rectTop - gutter - gap;
    const openUpward =
      spaceBelow < Math.min(200, estimatedHeight) && spaceAbove > spaceBelow;
    const availableSpace = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(288, availableSpace));

    setCoords({
      top: rectBottom + gap,
      bottom: viewportH - rectTop + gap,
      left,
      width,
      maxHeight,
      openUpward,
    });
  }, [menuMinWidth, options.length]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);

    const handleScrollOrResize = (e: Event) => {
      if (
        e.type === "scroll" &&
        menuRef.current &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
      ) {
        return;
      }
      updatePosition();
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "Tab") {
        setOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex((prev) =>
          options.length === 0 ? -1 : (prev + 1) % options.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex((prev) =>
          options.length === 0
            ? -1
            : (prev - 1 + options.length) % options.length
        );
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        setActiveIndex((curr) => {
          const picked = options[curr];
          if (picked) {
            onChange(picked.value);
            setOpen(false);
            triggerRef.current?.focus();
          }
          return curr;
        });
      }
    };

    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.visualViewport?.addEventListener("resize", handleScrollOrResize);
    window.visualViewport?.addEventListener("scroll", handleScrollOrResize);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.visualViewport?.removeEventListener("resize", handleScrollOrResize);
      window.visualViewport?.removeEventListener("scroll", handleScrollOrResize);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, options, selectedIndex, onChange, updatePosition]);

  useEffect(() => {
    if (!open || activeIndex < 0 || !menuRef.current) return;
    const item = menuRef.current.querySelector<HTMLElement>(
      `[data-option-index="${activeIndex}"]`
    );
    item?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const handleSelect = (opt: LedgerSelectOption) => {
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const sizeClasses =
    size === "sm"
      ? "px-2.5 py-1.5 text-xs"
      : "px-3 py-2 text-sm";

  // Group options while preserving exact order and flat option indices
  const groupedBlocks = useMemo(() => {
    const blocks: Array<{
      group: string | null;
      items: Array<{ opt: LedgerSelectOption; flatIndex: number }>;
    }> = [];
    options.forEach((opt, idx) => {
      const grp = opt.group ?? null;
      const last = blocks[blocks.length - 1];
      if (!last || last.group !== grp) {
        blocks.push({ group: grp, items: [{ opt, flatIndex: idx }] });
      } else {
        last.items.push({ opt, flatIndex: idx });
      }
    });
    return blocks;
  }, [options]);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => {
          if (disabled) return;
          if (!open) updatePosition();
          setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-[4px] border bg-surface-solid text-left font-medium text-ink transition-colors focus:outline-none disabled:cursor-not-allowed disabled:bg-rail disabled:text-ink-muted ${sizeClasses} ${
          open
            ? "border-accent"
            : "border-hairline hover:border-hairline-strong focus:border-accent"
        } ${className}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selectedOption?.dotClassName && (
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${selectedOption.dotClassName}`}
            />
          )}
          {selectedOption ? (
            selectedOption.code ? (
              <span className="flex min-w-0 items-baseline gap-1.5 truncate">
                <span className="shrink-0 font-mono-tabular font-semibold text-ink">
                  {selectedOption.code}
                  {selectedOption.sublabel ? ":" : ""}
                </span>
                {selectedOption.sublabel && (
                  <span className="truncate font-normal text-ink-muted">
                    {selectedOption.sublabel}
                  </span>
                )}
              </span>
            ) : (
              <span className="truncate">{selectedOption.label}</span>
            )
          ) : (
            <span className="truncate text-ink-muted">{placeholder}</span>
          )}
        </span>

        <m.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex shrink-0 items-center justify-center text-ink-muted"
          aria-hidden="true"
        >
          <ChevronDown className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
        </m.span>
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <m.div
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-label={ariaLabel ?? "Options"}
                initial={{
                  opacity: 0,
                  y: coords.openUpward ? 6 : -6,
                  scale: 0.985,
                }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  y: coords.openUpward ? 4 : -4,
                  scale: 0.985,
                }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: "fixed",
                  top: coords.openUpward ? undefined : coords.top,
                  bottom: coords.openUpward ? coords.bottom : undefined,
                  left: coords.left,
                  width: coords.width,
                  maxHeight: coords.maxHeight,
                  transformOrigin: coords.openUpward
                    ? "bottom center"
                    : "top center",
                }}
                className="z-[80] overflow-y-auto rounded-[6px] border border-hairline-strong bg-popover py-1"
              >
                {groupedBlocks.map((block, bIdx) => (
                  <div
                    key={`${block.group ?? "ungrouped"}-${bIdx}`}
                    className={
                      bIdx > 0 ? "mt-1 border-t border-hairline pt-1" : ""
                    }
                  >
                    {block.group && (
                      <div className="bg-subtle px-3 py-1 font-mono-tabular text-[11px] font-medium text-ink-muted">
                        {block.group}
                      </div>
                    )}
                    {block.items.map(({ opt, flatIndex }) => {
                      const isSelected = opt.value === value;
                      const isHighlighted = flatIndex === activeIndex;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          data-option-index={flatIndex}
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={() => handleSelect(opt)}
                          className={`flex w-full items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors ${
                            size === "sm" ? "text-xs" : "text-[13.5px]"
                          } ${
                            isSelected
                              ? "bg-accent-tint text-ink"
                              : isHighlighted
                              ? "bg-hover text-ink"
                              : "text-ink hover:bg-hover"
                          }`}
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2.5">
                            {opt.dotClassName && (
                              <span
                                aria-hidden="true"
                                className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClassName}`}
                              />
                            )}
                            {opt.code ? (
                              <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                                <span className="shrink-0 font-mono-tabular font-semibold text-ink">
                                  {opt.code}
                                  {opt.sublabel ? ":" : ""}
                                </span>
                                {opt.sublabel && (
                                  <span className="truncate text-ink-muted">
                                    {opt.sublabel}
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="truncate font-medium">
                                {opt.label}
                              </span>
                            )}
                          </span>

                          {isSelected && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-accent"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </m.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
