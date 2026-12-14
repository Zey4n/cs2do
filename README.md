# CS2DO (Computer Sciences To Do's)

A shared block deadline calendar, list board, moderation queue, and one-click Messenger GC digest generator built for **UP Manila BS Computer Science** (`StatComp` & `HI` tracks), targeting `cs2do.vercel.app`.

## Features

- **Public Read-Only Board:** Calendar View + Urgency-grouped List View with zero login friction.
- **Smart Track Tabs:** `All` (with `Shared only` toggle), `StatComp` (`StatComp + Shared + UPM Calendar`), and `HI` (`HI + Shared + UPM Calendar`) — pre-seeded with verified 2nd Year 2nd Sem major subjects (no GEs/PEs) and the official UPM AY 2026–2027 calendar.
- **Copy for GC (Steph Format):** One-click Messenger digest with squared Unicode course codes (`🄲🄼🅂🄲 121`), grouped sections (`Lab 1A` / `Lab 1B`), suspension callouts, and the `---------------------------------------` academic calendar divider.
- **Pseudonymous Posting + Prestige System:** Allowlisted `@up.edu.ph` Google accounts can hide their name publicly (enforced in Postgres via `public_deadlines`) while building Prestige (`+10` approved, `-15` rejected, auto-approve at `30` Prestige).
- **Block Rep & Admin Console (`/admin`):** Moderation queue (shows real submitter + Prestige), dynamic course/curriculum preset manager, and bulk `@up.edu.ph` allowlist importer.

## Zero-Secret Quick Start (Demo Mode)

Anyone in the block can run CS2DO locally without any Supabase credentials:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). When `NEXT_PUBLIC_SUPABASE_URL` is unset, CS2DO runs in **Local Demo Mode** backed by `localStorage`, complete with a Demo Persona switcher (`Guest`, `Migs · 20/30 Prestige`, `Yani · Trusted`, `Steph · Block Rep`).

> **Windows PowerShell note:** If `npm` is blocked by execution policy, run `npm.cmd install` and `npm.cmd run dev`.

## Production Setup (Supabase + Vercel)

1. Create a Supabase project and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) followed by [`supabase/seed.sql`](supabase/seed.sql).
2. Enable **Google OAuth** in Supabase Auth and add `<your-domain>/auth/callback` to Redirect URLs.
3. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN=up.edu.ph`
   - `NEXT_PUBLIC_SITE_URL=https://cs2do.vercel.app`
4. Seed your initial admin/block rep email into `public.block_allowlist` with `default_role = 'admin'` (or `'block_rep'`), sign in, and bulk-import classmates via `/admin`.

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
