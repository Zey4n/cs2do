---
name: Padre Faura Academic Ledger v2
description: Archival paper and UP heritage design system for CS2DO, featuring daylight-first limestone rails, crisp white ledger sheets, 1px hairlines, and forced-enabled tactile motion.
colors:
  primary: "#7B1113"
  surface: "#F8F6F1"
  surface-elevated: "#FFFFFF"
  rail: "#EFECE4"
  ink: "#171B1F"
  ink-muted: "#5A626A"
  forest: "#0F5132"
  hairline: "#E1DDD3"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "1.75rem"
    fontWeight: "600"
    lineHeight: "1.18"
    letterSpacing: "-0.02em"
  body:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: "400"
    lineHeight: "1.5"
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: "500"
    lineHeight: "1.35"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface-elevated}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  ledger-sheet:
    backgroundColor: "{colors.surface-elevated}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.md}"
---

# Design System: Padre Faura Academic Ledger v2

## Overview

**Padre Faura Academic Ledger v2** is a daylight-first editorial utility design system crafted for **CS2DO (`BSCS | To-Dos`)**, the shared block deadline tracker for UP Manila BS Computer Science (`Statistical Computing` and `Health Informatics` tracks). It pairs the quiet authority of archival registrar ledgers with fast, high-contrast academic triage.

- **Mode:** `Operate` — immediate scanability, predictable controls, and tabular precision outrank ornament.
- **Signature Move:** **Registrar Timetable Rail** — aligned tabular `IBM Plex Mono` dates with live relative countdowns, tinted archival course stamps, un-boxed inline `LAB`/`LEC` metadata, and a live `Asia/Manila` PHT Dateplate.

## Colors

| Token | Hex | Role |
|---|---|---|
| `--cs2do-canvas` | `#F8F6F1` | Archival bone ground |
| `--cs2do-surface` | `#FFFFFF` | Crisp ledger sheets, modals, calendar grid, PHT Dateplate |
| `--cs2do-rail` | `#EFECE4` | Warm limestone left rail, demo strip, weekday header, quiet stone pills |
| `--cs2do-hover` | `#F3F0E8` | Row and menu hover paper |
| `--cs2do-border` | `#E1DDD3` | 1px structural hairlines & row dividers |
| `--cs2do-ink` | `#171B1F` | Primary ink (headings, titles, active tabs) |
| `--cs2do-ink-secondary` | `#5A626A` | Secondary ink (dates, helper labels, metadata) |
| `--cs2do-maroon` | `#7B1113` | UP Maroon — `3px` top bookmark bar, active track fill, `Exam` badges, primary CTAs, imminent countdowns |
| `--cs2do-maroon-hover` | `#610D0F` | UP Maroon hover fill |
| `--cs2do-maroon-tint` | `#FDF1F1` | Subtle maroon tint for non-table accents |
| `--cs2do-forest` | `#0F5132` | UP Forest — `UPM Academic Calendar`, `Holiday` badges, live clock dot |
| `--cs2do-forest-tint` | `#ECF6F0` | UP Forest tint for calendar/holiday pills |

All course stamps use high-contrast archival tints (`>= 4.5:1`, targeting `>= 7:1`) paired with muted rail indicator dots.

## Typography

- **Display & Section Headers (`Source Serif 4` Semibold):** Used for the `CS2DO` masthead wordmark, active view masthead (`My Subjects`, `All Tracks`, etc.), calendar month title, modal/drawer headings, and urgency section headers (`Urgent / Today`, `This Week`, `Next Week`, `Upcoming`, `Date TBA`, `Past`). Tracking `-0.02em`.
- **UI & Requirement Titles (`IBM Plex Sans` 400/500/600):** Clean, compact `13.5px–14px` body and control labels.
- **Dates, Course Codes & Live Clock (`IBM Plex Mono` 400/500/600):** Strictly paired with `font-variant-numeric: tabular-nums` so columns and live ticking seconds align vertically without layout jitter.

## Layout

- **Top Bookmark Bar:** Full-width `3px` solid `#7B1113` UP Maroon strip at the very top edge.
- **Sticky Utility Header (`56px`):** `CS2DO` wordmark + semester stamp on left, centered keyword search (`/` shortcut) on desktop, `Copy for Announcement`, `+ Add deadline`, Moderation link (when applicable), and user pill on right.
- **Two-Column Desktop Workspace (`lg+`):** Fixed `248px` `#EFECE4` warm limestone left rail (nested Tracks, 9 colored Subject filters, `Show` checkboxes for `UPM Academic Calendar` & `Holidays`, `Manage subjects`) + fluid `#F8F6F1` main ledger workspace.
- **Mobile (`< 1024px`):** Slide-over left rail drawer, horizontal scrollable track chips, compact PHT Dateplate strip, inline search, and clean stacked ledger rows.

## Elevation & Depth

Zero drop shadows (`shadow-none`). Depth is communicated exclusively through tonal layering (`#F8F6F1` bone ground, `#EFECE4` limestone rail, `#FFFFFF` crisp sheets) and crisp `1px solid #E1DDD3` hairlines.

## Shapes

Architectural cut-paper radii:
- `2px` (`rounded-[2px]`) for segmented switch thumbs
- `4px` (`rounded-[4px]`) for buttons, inputs, course stamps, and badges
- `6px` (`rounded-[6px]`) for ledger sheets, calendar frame, modals, and cards

## Components

- **Ledger Masthead & Live PHT Dateplate:** Active scope heading + workload summary on left, bordered `#FFFFFF` ticking `Asia/Manila` clock accurate to seconds on right.
- **Timetable Rows:** Desktop `248px / 104px / 1fr / auto` grid with `Due (PHT) | Course | Requirement | Type` column headers on the first sheet; un-boxed inline `LAB` / `LEC` / `Anonymous` / `Tentative` metadata; solid `#7B1113` white-text `Exam` badge; and inline `Info` button opening the detail & Entry History drawer.
- **Motion & Continuity:** Driven by `motion/react` (`LazyMotion features={domMax}`) with `<MotionConfig reducedMotion="never">` and active CSS keyframes so spring transitions (`layoutId` pills, `popLayout` list reflow, drawer/modal springs, view crossfades) remain crisp even when OS/Windows animation effects are disabled.

## Do's and Don'ts

- **Do** separate sheets, rails, and rows with `1px solid #E1DDD3` hairlines.
- **Do** enforce `tabular-nums` on all dates, times, counters, and course stamps.
- **Don't** use drop shadows, `border-l-4` left stripes, pink backgrounds behind exam rows, gradient text, uppercase eyebrow kickers above headings, emoji UI icons, or `→` arrows on buttons.
