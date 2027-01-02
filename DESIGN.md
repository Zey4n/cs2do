---
name: Classic (Padre Faura Academic Ledger v2)
description: Archival paper and UP heritage design system for CS2DO, featuring daylight-first limestone rails, crisp white ledger sheets, pastel course-coded rows, 1px hairlines, and forced-enabled tactile motion.
colors:
  primary: "#7B1113"
  surface: "#F8F6F1"
  surface-elevated: "#FFFFFF"
  surface-subtle: "#FAF8F4"
  rail: "#EFECE4"
  ink: "#171B1F"
  ink-muted: "#5A626A"
  forest: "#0F5132"
  hairline: "#E1DDD3"
  hairline-strong: "#CFC9BC"
  accent-hairline: "#E8CDCC"
typography:
  display:
    fontFamily: "Besley, Georgia, serif"
    fontSize: "1.75rem"
    fontWeight: "600"
    lineHeight: "1.18"
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Asap, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: "400"
    lineHeight: "1.5"
  tabular:
    fontFamily: "Asap, ui-sans-serif, system-ui, sans-serif"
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

# Design System: Classic (Padre Faura Academic Ledger v2)

## Overview

**Classic** (`data-theme="classic"`) is the default daylight-first editorial utility design system crafted for **CS2DO (`To-Dos | BSCS`)**, the shared block deadline tracker for UP Manila BS Computer Science (`Statistical Computing` and `Health Informatics` tracks). It pairs the quiet authority of archival registrar ledgers with fast, high-contrast academic triage.

- **Mode:** `Operate` — immediate scanability, predictable controls, and tabular precision outrank ornament.
- **Brand Mark:** Vector `{ ●—●—● } CS2DO` lockup (plump C-style curly braces, 3-node graph checkmark, soft-serif display lettering, and 3-pixel burst on `O`), colored dynamically via `--cs2do-logo-primary`, `--cs2do-logo-accent`, and `--cs2do-logo-ink`.
- **Signature Move:** **Registrar Timetable Rail & Subject-Coded Rows** — aligned tabular `Asap` dates, course-identifying pastel row tints paired with course-colored code pills (`CourseCodePill`, a deeper opaque mix of the same course hue; neutral once past or done), `4px` left accent stripes (solid UP Maroon for Exams), `Today` / `Tomorrow` / `This Week` / `Next Week` / `Upcoming` / `Past` urgency groups, and a `Besley` PHT Dateplate.

## Themes (`globals.css`)

CS2DO ships two first-class themes selectable in onboarding/profile setup (`src/lib/constants/themes.ts`) and persisted in `profiles.theme` + `cs2do.theme.v1`:

1. **`Classic` (`data-theme="classic"`, default):** Daylight-first archival paper ground, limestone rails, UP Maroon `#7B1113`, UP Forest `#0F5132`, crisp white sheets, and 11 pastel full-row course fills.
2. **`Cosmos` (`data-theme="cosmos"`):** Interstellar Nebula night-sky counterpart layered over `CosmosBackdrop.tsx`:
   - Deep cosmic void (`#060510`) with 3 pure-GPU drifting JWST nebula clouds (`translate3d`/`scale`), slow-rotating celestial orbital coordinate arcs, a `<canvas>` 3-depth parallax starfield + 4-point JWST diffraction stars + periodic shooting stars, and desktop cursor starlight sheen (`--cosmos-mx`/`--cosmos-my`). All animations stay force-enabled (`<MotionConfig reducedMotion="never">`).
   - Frosted cosmic glass chrome (`rgba(16, 14, 32, 0.78)` with `backdrop-filter: blur(16px)` and starlight rim hairlines `rgba(218, 206, 255, 0.16)`), starlight ink (`#F5F3FC`), starlight rose-crimson (`#DF577B`), celestial gold clock/countdowns (`#EAB86B`), aurora teal (`#42BDB9`), and 11 dark-mode translucent jewel course row fills (`--cs2do-c-*`).

| CSS Variable | Tailwind Token | Classic Value | Role |
|---|---|---|---|
| `--cs2do-canvas` | `bg-canvas` | `#F8F6F1` | Archival bone ground |
| `--cs2do-surface` | `bg-surface` | `#FFFFFF` | Modals, inputs, weekday cards |
| `--cs2do-surface-subtle` | `bg-subtle` | `#FAF8F4` | Header bands, modal footers, agenda trays |
| `--cs2do-rail` | `bg-rail` | `#EFECE4` | Warm limestone sidebar rail, demo strip, switch tracks |
| `--cs2do-hover` | `bg-hover` | `#F3F0E8` | Interactive hover surface |
| `--cs2do-border` | `border-hairline` | `#E1DDD3` | 1px structural hairlines & row dividers |
| `--cs2do-border-strong` | `border-hairline-strong` | `#CFC9BC` | Control hover borders & custom scrollbars |
| `--cs2do-ink` | `text-ink` | `#171B1F` | Primary ink (headings, titles, active tabs) |
| `--cs2do-ink-secondary` | `text-ink-muted` | `#5A626A` | Secondary ink (dates, helper labels, metadata) |
| `--cs2do-maroon` | `bg-accent` / `text-accent` | `#7B1113` | UP Maroon — `3px` bookmark bar, active track fill, `Exam` badges, primary CTAs, imminent countdowns |
| `--cs2do-maroon-hover` | `bg-accent-hover` | `#610D0F` | UP Maroon hover fill |
| `--cs2do-maroon-tint` | `bg-accent-tint` | `#FDF1F1` | LiveDateplate background, confirmation alerts |
| `--cs2do-maroon-border` | `border-accent-hairline` | `#E8CDCC` | LiveDateplate & destructive action borders |
| `--cs2do-clock` | `text-clock` | `#7B1113` | LiveDateplate PHT time & imminent countdowns (`#EAB86B` in Cosmos) |
| `--cs2do-on-accent` | `text-on-accent` | `#FFFFFF` | High-contrast ink on `bg-accent` controls |
| `--cs2do-forest` | `bg-forest` / `text-forest` | `#0F5132` | UP Forest (`#42BDB9` in Cosmos) — `Mark as done` badges, calendar/holiday toggles, logo accent nodes |
| `--cs2do-forest-tint` | `bg-forest-tint` | `#ECF6F0` | Completion pills & holiday/academic tints |
| `--cs2do-forest-border` | `border-forest-hairline` | `#C8DFD1` | Completion badge borders |

## Typography

- **Display & Section Headers (`Besley` 400–900):** A Clarendon whose ball terminals echo the logo lettering. Used for section headings (`Today`, `Tomorrow`, `This Week`, `Next Week`, `Upcoming`, `Past`), view mastheads, calendar month title, modal/drawer titles, and the PHT Dateplate. Tracking `-0.02em`.
- **UI & Requirement Titles (`Asap` 400–800):** Clean, compact `13px–14.5px` body, button, and requirement titles.
- **Dates, Course Codes & Header Comment (`Asap` 400–600, not monospace):** Strictly paired with `font-variant-numeric: tabular-nums` (`font-mono-tabular`) for aligned columns, countdowns, and `// UP Manila · BSCS` header stamp.

## Layout & Interaction

- **Top Bookmark Bar & Sticky Header (`56px`):** `3px` UP Maroon bar above `{ ●—●—● } CS2DO`, `// UP Manila · BSCS` comment on desktop (`lg+`), moderator `Copy for Announcement` megaphone button, `+ Add deadline`, user profile trigger (opening Onboarding/Theme setup), and `Log out`.
- **Calendar:** Only today has the accent outline and bar. Every past date is dimmed and carries the logo check (`CS2DOCheck`), which means the date has passed, not that the work was done. It is forest green on dates that had something due and faint (`hairline-strong`) on empty ones, so a past month stays calm. On phones it replaces the item count.
- **Link Preview:** The calendar page image (`link-preview-image.tsx`) comes in Classic, Harbor, Sakura, and Matcha. `Copy for Announcement` links to a random one (`/?look=sakura`); the plain link always shows Classic. The look never changes the visitor's theme.
- **Admin Console (`/admin`):** Same solid accent header and forest bar as the board. Three equal tabs on one line, kept in the address as `?tab=`. On phones the form for adding classmates folds above the member list.
- **Two-Column Desktop Workspace (`lg+`):** Collapsible `264px` `#EFECE4` limestone rail (`My Subjects`, `All Tracks`, `Statistical Computing`, `Health Informatics`, colored `Subjects` filter, `Show` checkboxes, `Edit Profile & Subjects`, `Moderation`, and unified `/about` handbook links) + scrollable main ledger workspace.
- **Profile Setup:** Three steps with a clickable progress bar: You, Board look, Subjects.
- **Layout (`profiles.board_layout`):** Chosen in the Board look step, in its own titled group above Theme, with a shared live preview (`BoardPreview.tsx`) that stays pinned while the options scroll on tall enough screens. `Default` shows the PHT Dateplate, view masthead, and summary; `Compact` starts at the category filters and To Do List. Phones keep the 1-line toolbar in both.
- **Mobile (`< 1024px`):** Reference-counted body scroll-locked drawers/modals (`useBodyScrollLock`), collapsed 1-line toolbar with unified expandable **Controls** panel, compact 2-line ledger rows with full `Month Day, Weekday` dates, and stacked subject subtitles.
- **Elevation, Controls & Motion:** Zero drop shadows (`shadow-none`). Custom `LedgerSelect` dropdowns (never native `<select>`). Driven by `motion/react` (`LazyMotion features={domMax}`) with `<MotionConfig reducedMotion="never">` so springs (`layoutId` pills, `popLayout` list reflow, drawer/modal springs, view crossfades) remain crisp regardless of OS animation preferences. Pop-ups open with a spring but close with the short `POPUP_EXIT` fade, so they stop blocking taps quickly.

## Do's and Don'ts

- **Do** use semantic theme tokens (`bg-canvas`, `bg-surface`, `border-hairline`, `text-ink`, `bg-accent`) so future themes adapt automatically via `[data-theme="..."]`.
- **Do** enforce `tabular-nums` on dates, times, countdowns, and course stamps, and require `ConfirmDialog` for destructive actions (5s cooldown for course deletion), saying plainly whether they can be undone.
- **Don't** use drop shadows, native `<select>` elements, gradient text, uppercase eyebrow kickers above headings, emoji UI icons, or `prefers-reduced-motion` animation-disabling media queries.
