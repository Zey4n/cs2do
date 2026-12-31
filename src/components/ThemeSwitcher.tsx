"use client";

import { useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, ChevronDown, Palette } from "lucide-react";
import { CS2DO_THEMES } from "@/lib/constants/themes";
import type { ThemeId } from "@/types/cs2do";

interface ThemeSwitcherProps {
  activeTheme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let curr = el?.parentElement ?? null;
  while (curr) {
    const overflowY = getComputedStyle(curr).overflowY;
    if (overflowY === "auto" || overflowY === "scroll") {
      return curr;
    }
    curr = curr.parentElement;
  }
  return null;
}

export function ThemeSwitcher({
  activeTheme,
  onSelectTheme,
}: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const followExpand = () => {
    const container = containerRef.current;
    const scrollParent = findScrollParent(container);
    if (!container || !scrollParent) return;

    const containerRect = container.getBoundingClientRect();
    const parentRect = scrollParent.getBoundingClientRect();
    const marginBottom = parentRect.bottom - 12;

    if (containerRect.bottom > marginBottom) {
      const parsedZoom = parseFloat(getComputedStyle(document.documentElement).zoom);
      const cssZoom = Number.isFinite(parsedZoom) && parsedZoom > 0 ? parsedZoom : 1;
      scrollParent.scrollTop += (containerRect.bottom - marginBottom) / cssZoom;
    }
  };

  const currentDef =
    CS2DO_THEMES.find((t) => t.id === activeTheme) ?? CS2DO_THEMES[0];

  return (
    <div ref={containerRef} className="space-y-1.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Switch theme"
        className="flex w-full items-center justify-between gap-2 rounded-[4px] border border-hairline bg-surface px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
      >
        <span className="flex items-center gap-2">
          <Palette className="h-3.5 w-3.5 text-accent" />
          <span>Theme</span>
        </span>
        <span className="flex items-center gap-1.5 text-xs text-ink-muted">
          <span className="flex items-center gap-0.5" aria-hidden="true">
            <span
              className="h-2.5 w-2.5 rounded-full border border-hairline-strong"
              style={{ backgroundColor: currentDef.swatches.canvas }}
            />
            <span
              className="h-2.5 w-2.5 rounded-full border border-hairline-strong"
              style={{ backgroundColor: currentDef.swatches.primary }}
            />
          </span>
          <span className="text-ink">{currentDef.name}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <m.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onUpdate={() => {
              if (open) followExpand();
            }}
            onAnimationComplete={() => {
              if (open) {
                followExpand();
                containerRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                });
              }
            }}
            className="overflow-hidden"
          >
            <div className="space-y-0.5 rounded-[4px] border border-hairline bg-popover p-1">
              {CS2DO_THEMES.map((theme) => {
                const active = theme.id === activeTheme;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      onSelectTheme(theme.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-start justify-between gap-2 rounded-[4px] border px-2 py-1.5 text-left transition-colors ${
                      active
                        ? "border-accent-hairline bg-accent-tint"
                        : "border-transparent hover:bg-hover"
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span
                          className="flex shrink-0 items-center gap-0.5"
                          aria-hidden="true"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-hairline-strong"
                            style={{ backgroundColor: theme.swatches.canvas }}
                          />
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-hairline-strong"
                            style={{ backgroundColor: theme.swatches.primary }}
                          />
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-hairline-strong"
                            style={{ backgroundColor: theme.swatches.accent }}
                          />
                        </span>
                        <span className="text-[12px] font-semibold text-ink">
                          {theme.name}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-snug text-ink-muted">
                        {theme.description}
                      </span>
                    </span>
                    {active && (
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    )}
                  </button>
                );
              })}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
