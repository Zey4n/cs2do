# CS2DO (BSCS | To-Dos)

A shared block deadline calendar, list board, moderation queue, and one-click Messenger GC digest generator built for **UP Manila BS Computer Science** (`StatComp` & `HI` tracks), live at `https://cs2do.vercel.app`.

## Features

- **Public Read-Only Board:** Calendar View + Urgency-grouped List View with zero login friction, styled in a warm-cream & UP Maroon palette with reduced-motion-safe micro-interactions.
- **Personalized `My Subjects` Onboarding:** Sign in via UP Mail (Google OAuth) to get greeted by first name (`"Hi, First Name"`), pick your BSCS track (`StatComp` or `HI`), confirm enrolled major subjects, and filter lab sections (`Lab 1A` / `Lab 1B`).
- **Smart Track Tabs & Streamlined Categories:** `My Subjects`, `All` (`Shared only`), `StatComp`, and `HI` tabs, plus 5 focused categories (`All types`, `Exams`, `Deadlines`, `UPM Calendar`, `Holiday`). Pre-seeded with verified 2nd Year 2nd Sem major subjects (no GEs/PEs) and the official UPM AY 2026–2027 academic calendar.
- **Copy for GC (Steph Format):** Defaults to **Exams and Deadlines only** (with opt-in toggles for UPM Calendar and Holiday), squared Unicode course codes (`🄲🄼🅂🄲 121`), grouped lab sections, live link, and `PHT` timestamp footer.
- **Pseudonymous Posting + Prestige System:** Allowlisted block members can mask their identity publicly (`public_deadlines` view in Postgres) while earning Prestige (`+10` approved, `-15` rejected, auto-approve at `30` Prestige).
- **Hardened Security & Moderator/Admin Console (`/admin`):** Internal RLS/trigger functions isolated in the `private` schema, `User` / `Moderator` / `Admin` role split with permanent Admin role lock, `audit_logs`, HTTP security headers, and allowlist management (`Moderator` can manage `User` entries; `Admin` manages all non-admin roles).

## Zero-Secret Quick Start (Demo Mode)

Anyone in the block can run CS2DO locally without any Supabase credentials:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). When `NEXT_PUBLIC_SUPABASE_URL` is unset, CS2DO runs in **Local Demo Mode** backed by `localStorage`, complete with a Demo Persona switcher (`Guest`, `Migs · 20/30 Prestige`, `Yani · Trusted`, `Steph · Block Rep`).

> **Windows PowerShell note:** If `npm` is blocked by execution policy, run `npm.cmd install` and `npm.cmd run dev`.

## Production Setup (Supabase + Vercel)

1. Create a Supabase project and run the numbered migrations in order, followed by the seed file:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   - [`supabase/migrations/002_allowlist_explicit_emails.sql`](supabase/migrations/002_allowlist_explicit_emails.sql)
   - [`supabase/migrations/003_student_onboarding.sql`](supabase/migrations/003_student_onboarding.sql)
   - [`supabase/migrations/004_security_hardening.sql`](supabase/migrations/004_security_hardening.sql)
   - [`supabase/migrations/005_allowlist_profile_guard.sql`](supabase/migrations/005_allowlist_profile_guard.sql)
   - [`supabase/migrations/006_anti_spam_guards.sql`](supabase/migrations/006_anti_spam_guards.sql)
   - [`supabase/migrations/007_role_guards_and_mod_allowlist.sql`](supabase/migrations/007_role_guards_and_mod_allowlist.sql)
   - [`supabase/migrations/008_lock_admin_promotion.sql`](supabase/migrations/008_lock_admin_promotion.sql)
   - [`supabase/seed.sql`](supabase/seed.sql)
2. Enable **Google OAuth** in Supabase Auth and add `<your-domain>/auth/callback` to Redirect URLs.
3. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN=up.edu.ph`
   - `NEXT_PUBLIC_SITE_URL=https://cs2do.vercel.app`
4. Seed your initial admin email into `public.block_allowlist` with `default_role = 'admin'`, sign in, and bulk-import classmates via `/admin`.

## Team Docs & Contributing

- [ARCHITECTURE.md](ARCHITECTURE.md) — Module map, team ownership, RLS/security invariants, and motion conventions
- [CONTRIBUTING.md](CONTRIBUTING.md) — Local workflow, PR guidelines, and post-launch backlog

## Scripts

- `npm run dev` — Start local Next.js dev server
- `npm run test` — Run Vitest unit tests
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run build` — Production build

## Team Merry Christmas, i miss you

- **Zeyan** — Technical Lead & Full-Stack Security Architect
- **Philip** — Backend & Core Systems Engineer
- **Yani** — UI/UX Designer & Frontend Developer
- **Sharah** — Brand Strategist & Frontend Developer
