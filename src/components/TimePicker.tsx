"use client";

import { useMemo } from "react";
import {
  LedgerSelect,
  type LedgerSelectOption,
} from "@/components/LedgerSelect";
import {
  formatTime24,
  parseTime24,
  type Meridiem,
} from "@/lib/time-utils";

export interface TimePreset {
  value: string;
  label: string;
}

interface TimePickerProps {
  idPrefix: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  presets?: TimePreset[];
  headerRight?: React.ReactNode;
}

const HOUR_OPTIONS: LedgerSelectOption[] = Array.from({ length: 12 }, (_, i) => {
  const num = i + 1;
  return { value: String(num), label: String(num) };
});

const STANDARD_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 59];

export function TimePicker({
  idPrefix,
  label,
  value,
  onChange,
  presets,
  headerRight,
}: TimePickerProps) {
  const { hour12, minute, period } = parseTime24(value);

  const minuteOptions: LedgerSelectOption[] = useMemo(() => {
    const mins = STANDARD_MINUTES.includes(minute)
      ? STANDARD_MINUTES
      : [...STANDARD_MINUTES, minute].sort((a, b) => a - b);
    return mins.map((m) => {
      const padded = String(m).padStart(2, "0");
      return { value: String(m), label: padded };
    });
  }, [minute]);

  const handleHourChange = (nextHourStr: string) => {
    onChange(formatTime24(Number(nextHourStr), minute, period));
  };

  const handleMinuteChange = (nextMinStr: string) => {
    onChange(formatTime24(hour12, Number(nextMinStr), period));
  };

  const handlePeriodChange = (nextPeriod: Meridiem) => {
    if (nextPeriod === period) return;
    onChange(formatTime24(hour12, minute, nextPeriod));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="block text-xs font-medium text-ink-muted">{label}</span>
        {headerRight}
      </div>

      {presets && presets.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const active = preset.value === value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => onChange(preset.value)}
                className={`rounded-full border px-2.5 py-1 font-mono-tabular text-[11px] font-medium transition-colors active:scale-[0.97] ${
                  active
                    ? "border-forest bg-forest text-on-forest"
                    : "border-hairline bg-surface-solid text-ink-muted hover:border-hairline-strong hover:bg-hover hover:text-ink"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-2 grid grid-cols-[1fr_auto_1fr_auto] items-center gap-1.5">
        <LedgerSelect
          id={`${idPrefix}-hour`}
          ariaLabel={`${label} hour`}
          value={String(hour12)}
          onChange={handleHourChange}
          options={HOUR_OPTIONS}
          size="md"
          menuMinWidth={76}
        />

        <span
          aria-hidden="true"
          className="font-mono-tabular text-sm font-semibold text-ink-muted"
        >
          :
        </span>

        <LedgerSelect
          id={`${idPrefix}-minute`}
          ariaLabel={`${label} minute`}
          value={String(minute)}
          onChange={handleMinuteChange}
          options={minuteOptions}
          size="md"
          menuMinWidth={76}
        />

        <div
          role="group"
          aria-label={`${label} AM or PM`}
          className="inline-grid h-[38px] grid-cols-2 rounded-[4px] border border-hairline bg-rail p-0.5"
        >
          {(["AM", "PM"] as const).map((p) => {
            const active = period === p;
            return (
              <button
                key={p}
                type="button"
                aria-pressed={active}
                onClick={() => handlePeriodChange(p)}
                className={`rounded-[2px] px-2.5 font-mono-tabular text-xs font-semibold transition-colors ${
                  active
                    ? "bg-accent text-on-accent"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
