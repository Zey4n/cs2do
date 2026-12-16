# CS2DO Architecture & Team Guardrails

CS2DO (**BSCS | To-Dos**) is the shared major-subject deadline tracker for UP Manila BS Computer Science (`StatComp` & `HI` tracks).

---

## 1. Stack & Directory Map

| Path | Purpose |
| --- | --- |
| `src/app/` | App Router pages (`/`, `/admin`, `/auth/callback`, `/privacy`, `/terms`, `error.tsx`, `not-found.tsx`), metadata/OG card (`layout.tsx`, `opengraph-image.tsx`), Server Actions (`actions.ts`). |
| `src/components/` | Client UI (`CS2DOBoard`, `Header`, `FilterBar`, `ListView`, `CalendarView`, `AddDeadlineModal`, `OnboardingModal`, `DeadlineDetailSheet`, `CopyForGcDrawer`, `AdminConsole`). |
| `src/lib/filters.ts` | Shared track/course/section filters, urgency grouping, role checks (`isAdmin`, `isModerator`), and `getSafeExternalUrl`. |
| `src/lib/gc-formatter.ts` | Messenger announcement generator (squared Unicode prefixes & timestamp footer). |
| `src/lib/data/` | Dual-mode data layer: `server-queries.ts` (live Supabase) + `demo-seed.ts` / `demo-store.ts` (zero-secret Local Demo Mode). |
| `src/types/` | App domain types (`cs2do.ts`) & generated Supabase schema types (`database.ts`). |
| `supabase/migrations/` | Numbered PostgreSQL schema, RLS, triggers, and security migrations (`001`–`008`). |

---

## 2. Team Ownership

- **Technical Lead & Security Architecture:** Auth, RLS policies, SQL migrations, server actions, security headers, CI & CODEOWNERS reviews.
- **Backend & Core Systems:** New Supabase tables/queries, server actions, `.ics` feed, notification/webhook features (uses a dev/staging Supabase project, never live prod).
- **UI/UX Systems & Frontend:** Layout hierarchy, calendar/list views, filtering UX, responsive polish (can work purely in zero-secret Local Demo Mode).
- **Brand & Interaction UX:** Visual branding, micro-interactions, palette polish, onboarding/empty-state copy (can work purely in zero-secret Local Demo Mode).

---

## 3. Non-Negotiable Security & Database Rules

1. **Public reads ALWAYS use `public_deadlines`, never `deadlines` directly.**
   `public.public_deadlines` intentionally stays `security_invoker = false` (`SECURITY DEFINER` view) so anonymous/block readers can view approved deadlines with `is_anonymous = true` masked to `'Anonymous'` at the database layer without ever querying `deadlines.created_by`.
2. **Never expose helper or trigger functions in `public`.**
   Internal RLS/trigger functions live in the `private` schema with `SET search_path = public` and `EXECUTE` revoked from `public`/`anon`.
3. **Every new table must enable RLS on creation.**
   Always wrap `auth.uid()` as `(select auth.uid())` inside policies (avoids per-row initplan re-evaluation), split `INSERT`/`UPDATE`/`DELETE` moderator/admin policies from `SELECT`, and add covering indexes on foreign keys.
4. **Respect `User` / `Moderator` / `Admin` role separation.**
   - `Admin` (`role = 'admin'`, `private.is_admin()`): strictly out-of-band (granted/revoked only directly in Supabase — never promoted or demoted via the web app/API); manages `User` ↔ `Moderator` promotions, `manual_trusted`, `Moderator` allowlist entries, `semesters`, and bypasses rate limits.
   - `Moderator` (`role = 'block_rep'`, `private.is_moderator()`): deadline moderation (`review_deadline()` -> `audit_logs`), `courses`, and adding/removing `User`-level (`default_role = 'student'`) allowlist emails.
   - `User` (`role = 'student'`): deadline submissions (`pending` until `30` Prestige or `manual_trusted`).
5. **No `SUPABASE_SERVICE_ROLE_KEY` in client or Next.js components.** All mutations go through Server Actions + RLS + Postgres triggers (`enforce_deadline_insert_rules`, `prevent_deadline_status_tampering`, `prevent_profile_privilege_escalation`).
6. **Anti-spam & quota protection:**
   - **Database:** `enforce_deadline_insert_rules()` caps non-admins at **10 submissions per 10 minutes** (in addition to the 5-pending cap for untrusted users), `deadlines`/`courses`/`profiles`/`user_courses` enforce strict Postgres `CHECK` length limits, and `UPDATE`/`DELETE` RLS checks `private.is_email_allowlisted` as an instant kill-switch.
   - **Next.js:** Guest visitors skip `supabase.auth.getUser()` in `src/middleware.ts` and `server-queries.ts`, and public board reads use `unstable_cache` (`revalidate: 60`, tag `"board-data"` invalidated via `revalidateTag("board-data")` on mutations).
7. **Sanitize external links.** Deadline `reference_url` values must be `http://` or `https://` only (enforced in Zod, DB `CHECK` constraint, and `getSafeExternalUrl`).
8. **Keep Local Demo Mode in sync.** Whenever a feature adds/changes fields in `src/types/cs2do.ts`, update `src/lib/data/demo-seed.ts` and `demo-store.ts` so UI devs without secrets can still run `npm run dev` cleanly.

---

## 4. Visual Polish & Motion Convention

- **Padre Faura Academic Ledger v2 palette (`DESIGN.md`):** `#F8F6F1` archival bone canvas, `#FFFFFF` crisp ledger sheets/modals, `#EFECE4` warm limestone rail, `#F3F0E8` hover paper, `#E1DDD3` 1px hairlines, `#171B1F` primary ink, `#5A626A` secondary ink, `#7B1113` UP Maroon primary accent, `#0F5132` UP Forest calendar/holiday accent. Zero drop shadows and zero `border-l-4` stripes.
- **Typography:** `Source Serif 4` for display/masthead/section headings, `IBM Plex Sans` for UI/body, and `IBM Plex Mono` (`tabular-nums`) for dates, countdowns, course stamps, and the live PHT Dateplate.
- **Forced-Enabled Motion (`src/components/MotionProvider.tsx` & `src/app/globals.css`):** Uses `motion/react` (`LazyMotion` with `domMax` and `<MotionConfig reducedMotion="never">`) plus crisp CSS transitions/keyframes so tab pills (`layoutId`), list reflows (`popLayout`), drawers, modals, and view switches stay animated even when Windows Animation Effects are disabled.

---

## 5. Branching, PRs & Deploys

1. Branch off `main` (`feat/...` or `fix/...`).
2. Before pushing, run locally:
   - `npm run test` (Windows: `npm.cmd run test`)
   - `npm run typecheck`
   - `npm run lint`
   - `npm run build`
3. Open a PR against `main`. Vercel automatically creates a Preview URL for design/QA review; merging to `main` deploys to `https://cs2do.vercel.app`.
