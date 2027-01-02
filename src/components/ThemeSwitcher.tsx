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

export function ThemeSwitcher({
  activeTheme,
  onSelectTheme,
}: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentDef =
    CS2DO_THEMES.find((t) => t.id === activeTheme) ?? CS2DO_THEMES[0];

  return (
    <div ref={containerRef} className="space-y-1">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Switch theme"
        className="flex w-full items-center justify-between gap-2 rounded-[4px] px-2 py-1.5 text-left text-[13px] font-medium text-ink transition-colors hover:bg-hover active:scale-[0.99]"
      >
        <span className="flex items-center gap-2.5">
          <Palette className="h-4 w-4 text-ink-muted" />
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
          <span>{currentDef.name}</span>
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
            onAnimationComplete={() => {
              if (open) {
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
                    title={theme.description}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-2 rounded-[4px] border px-2 py-1 text-left transition-colors ${
                      active
                        ? "border-accent-hairline bg-accent-tint"
                        : "border-transparent hover:bg-hover"
                    }`}
                  >
                    <span
                      className="flex shrink-0 items-center gap-0.5"
                      aria-hidden="true"
                    >
                      {[
                        theme.swatches.canvas,
                        theme.swatches.primary,
                        theme.swatches.accent,
                      ].map((color) => (
                        <span
                          key={color}
                          className="h-2.5 w-2.5 rounded-full border border-hairline-strong"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    <span className="flex-1 text-[12px] font-semibold text-ink">
                      {theme.name}
                    </span>
                    {active && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-accent" />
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
