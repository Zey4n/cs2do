# Contributing to CS2DO

Welcome! Once 2nd Sem starts, anyone in the block is encouraged to add features or fix bugs via Pull Requests.

## Local Setup

1. Fork and clone the repository.
2. Install dependencies (`npm install` or `npm.cmd install` on Windows).
3. Run `npm run dev` — CS2DO automatically runs in **Local Demo Mode** with realistic 2nd Sem courses and UPM calendar data, so you do **not** need production database keys.
4. Before opening a PR, make sure all checks pass:
   ```bash
   npm run test
   npm run typecheck
   npm run lint
   npm run build
   ```

## Good First Issues (Post-Launch Backlog)

Looking for something to build? Pick one of these:

1. **Personal "Mark as Done" checkboxes:** Let students check off deadlines they finished (`localStorage` for guests, optional Supabase table for signed-in users).
2. **`.ics` Calendar Subscription Feed:** Expose `/api/calendar.ics?track=statcomp|hi|all` so blockmates can subscribe from Google Calendar or Apple Calendar.
3. **Flag / Suggest Correction Workflow:** Add a "Flag wrong date or duplicate" button on deadline cards that routes to `/admin`.
4. **Prestige Badges & Block Leaderboard:** Show contributor milestones (`Newcomer`, `Trusted`, `Block Hero`) while respecting anonymous posts.
5. **Dark Mode & Custom Course Themes:** Respect `prefers-color-scheme` and add a theme toggle in the header.
6. **Discord / Messenger Webhook Digest:** Scheduled daily/weekly summary poster powered by `formatForGc`.

## PR Guidelines

- Keep changes focused and small.
- Never commit `.env.local` or real student email lists.
- Include screenshots in your PR description for any UI changes.
