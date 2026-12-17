"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, ChevronDown, Palette } from "lucide-react";
import { CS2DO_THEMES, type ThemeDefinition } from "@/lib/constants/themes";
import type { ThemeId } from "@/types/cs2do";

interface ThemeSwitcherProps {
  variant: "popover" | "sidebar";
  activeTheme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

function ThemeOptionItem({
  theme,
  active,
  role,
  onSelect,
}: {
  theme: ThemeDefinition;
  active: boolean;
  role?: "menuitemradio";
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role ? active : undefined}
      onClick={onSelect}
      className={`flex w-full items-start justify-between gap-2.5 rounded-[4px] border px-2.5 py-2 text-left transition-colors ${
        active
          ? "border-accent-hairline bg-accent-tint"
          : "border-transparent hover:bg-hover"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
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
          <span className="text-[12.5px] font-semibold text-ink">
            {theme.name}
          </span>
        </span>
        <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">
          {theme.description}
        </span>
      </span>
      {active && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />}
    </button>
  );
}

export function ThemeSwitcher({
  variant,
  activeTheme,
  onSelectTheme,
}: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentDef =
    CS2DO_THEMES.find((t) => t.id === activeTheme) ?? CS2DO_THEMES[0];

  useEffect(() => {
    if (variant !== "popover" || !open) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    window.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [variant, open]);

  if (variant === "sidebar") {
    return (
      <div className="space-y-1.5">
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
              className="overflow-hidden"
            >
              <div className="space-y-1 rounded-[4px] border border-hairline bg-popover p-1.5">
                {CS2DO_THEMES.map((theme) => (
                  <ThemeOptionItem
                    key={theme.id}
                    theme={theme}
                    active={theme.id === activeTheme}
                    onSelect={() => {
                      onSelectTheme(theme.id);
                      setOpen(false);
                    }}
                  />
                ))}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Switch theme"
        title="Switch theme"
        className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-hairline bg-surface px-2.5 text-[12.5px] font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-hover active:scale-[0.98]"
      >
        <Palette className="h-3.5 w-3.5 text-accent" />
        <span>{currentDef.name}</span>
        <span className="flex items-center gap-0.5" aria-hidden="true">
          <span
            className="h-2 w-2 rounded-full border border-hairline-strong"
            style={{ backgroundColor: currentDef.swatches.primary }}
          />
          <span
            className="h-2 w-2 rounded-full border border-hairline-strong"
            style={{ backgroundColor: currentDef.swatches.accent }}
          />
        </span>
        <ChevronDown
          className={`h-3 w-3 text-ink-muted transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            role="menu"
            aria-label="Choose theme"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full z-50 mt-1.5 w-64 origin-top-right rounded-[6px] border border-hairline-strong bg-popover p-1.5 shadow-xl"
          >
            <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">
              Theme
            </div>
            <div className="space-y-1">
              {CS2DO_THEMES.map((theme) => (
                <ThemeOptionItem
                  key={theme.id}
                  theme={theme}
                  active={theme.id === activeTheme}
                  role="menuitemradio"
                  onSelect={() => {
                    onSelectTheme(theme.id);
                    setOpen(false);
                  }}
                />
              ))}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
