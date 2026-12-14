# CS2DO — BSCS | To-Dos

Shared academic deadline tracker, calendar board, moderation queue, and group-chat announcement formatter for **UP Manila BS Computer Science** (**Statistical Computing** and **Health Informatics** tracks).

**Live:** https://cs2do.vercel.app

---

## Overview & Key Features

- **Calendar & Urgency-Grouped List Views:** Public read-only deadline board with zero login friction, defaulting to **Exams + Deadlines** alongside **All types**, **Exams**, **Deadlines**, **UPM Calendar**, and **Holiday** filters.
- **Track-Aware Filtering & Personalized `My Subjects`:** Filter by **My Subjects**, **All**, **Statistical Computing**, or **Health Informatics**, with first-time onboarding to confirm enrolled major subjects (excluding GEs/PEs) and lab sections (`Lab 1A`, `Lab 1B`).
- **One-Click GC Announcement Formatter:** Generates Messenger-ready updates defaulting to **Exams and Deadlines only** (with opt-in toggles for UPM Calendar and Holiday), squared Unicode course codes (`🄲🄼🅂🄲 121`), grouped sections, live site link, and `PHT` timestamp.
- **Database-Enforced Anonymity & Prestige:** Allowlisted block members can post anonymously (masked at the Postgres view layer via `public_deadlines`) while earning Prestige (`+10` approved, `-15` rejected, auto-publish at `30` Prestige).
- **Hardened RBAC & Moderation Console (`/admin`):** Three-tier permissions (**User**, **Moderator**, **Admin**) with an out-of-band Supabase-only Admin lock, `private` schema RLS/trigger isolation, `audit_logs`, per-user submission rate limits, and bulk allowlist management.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, Server Actions, `unstable_cache`) |
| Language & Styling | TypeScript, Tailwind CSS v4 |
| Database & Auth | Supabase (PostgreSQL 15+, Row-Level Security, Google OAuth) |
| Validation & Testing | Zod, Vitest |
| Hosting & CI | Vercel, GitHub Actions (`test`, `typecheck`, `lint`, `build`) |

---

## Local Development (Zero-Secret Demo Mode)

Contributors can run and develop UI features locally without any database credentials:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). When `NEXT_PUBLIC_SUPABASE_URL` is unset, CS2DO boots in **Local Demo Mode** backed by `localStorage` with a Persona switcher (`Guest`, `Migs · New User`, `Yani · Trusted User`, `Steph · Moderator`).

> **Windows PowerShell:** If `npm` script execution is restricted, use `npm.cmd install` and `npm.cmd run dev`.

---

## Production Setup (Supabase + Vercel)

1. Create a Supabase project and apply the numbered migrations in order, followed by the seed data:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   - [`supabase/migrations/002_allowlist_explicit_emails.sql`](supabase/migrations/002_allowlist_explicit_emails.sql)
   - [`supabase/migrations/003_student_onboarding.sql`](supabase/migrations/003_student_onboarding.sql)
   - [`supabase/migrations/004_security_hardening.sql`](supabase/migrations/004_security_hardening.sql)
   - [`supabase/migrations/005_allowlist_profile_guard.sql`](supabase/migrations/005_allowlist_profile_guard.sql)
   - [`supabase/migrations/006_anti_spam_guards.sql`](supabase/migrations/006_anti_spam_guards.sql)
   - [`supabase/migrations/007_role_guards_and_mod_allowlist.sql`](supabase/migrations/007_role_guards_and_mod_allowlist.sql)
   - [`supabase/migrations/008_lock_admin_promotion.sql`](supabase/migrations/008_lock_admin_promotion.sql)
   - [`supabase/seed.sql`](supabase/seed.sql)
2. Enable **Google OAuth** in Supabase Auth and register `<your-domain>/auth/callback` in Redirect URLs.
3. Configure `.env.local` (or Vercel Environment Variables) from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN=up.edu.ph`
   - `NEXT_PUBLIC_SITE_URL=https://cs2do.vercel.app`
4. Provision initial `admin` accounts directly in Supabase (`public.block_allowlist` / `public.profiles`), as Admin roles are intentionally locked out of web-app promotion.

---

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run test` — Run Vitest unit tests
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run build` — Build for production

---

## Documentation & Contributing

- [ARCHITECTURE.md](ARCHITECTURE.md) — Directory map, team ownership, RLS/security invariants, and motion conventions
- [CONTRIBUTING.md](CONTRIBUTING.md) — Branching, PR workflow, and post-launch feature backlog

---

## Maintainers

- **Zeyan** — Technical Lead & Full-Stack Security Architect
- **Philip** — Backend & Core Systems Engineer
- **Yani** — UI/UX Designer & Frontend Developer
- **Sharah** — Brand Strategist & Frontend Developer
