# CS2DO — BSCS | To-Dos

## Product Overview

**CS2DO** is the shared major-subject deadline tracker, monthly calendar, moderation queue, and Messenger group-chat announcement formatter for **UP Manila BS Computer Science** (**Statistical Computing** and **Health Informatics** tracks).

## Audience & Usage Scene

- **Primary Users:** UP Manila BSCS students (2nd–4th Year) checking upcoming machine problems, problem sets, long exams, and official UPM calendar dates on laptops and phones throughout the day.
- **Moderators & Admins:** Block representatives and technical leads reviewing anonymous/new-user submissions, curating semester courses, and maintaining the UP Mail (`@up.edu.ph`) allowlist.
- **Guest Viewers:** Public read-only access to approved deadlines with zero login friction.

## Core Jobs

1. **Triage Deadlines Fast:** Scan urgency-grouped deadlines (`Urgent / Today`, `This Week`, `Next Week`, `Upcoming`, `Date TBA`) or switch to the monthly `Calendar View`.
2. **Personalize `My Subjects`:** Confirm enrolled major courses and lab sections (`Lab 1A`, `Lab 1B`) via onboarding to filter out unrelated tracks and sections.
3. **Copy for Announcement:** Generate Messenger-ready updates with squared Unicode course codes (`🄲🄼🅂🄲 121`), track tags, live URL, and `PHT` timestamp in one click.
4. **Crowdsource Safely:** Allowlisted students can submit deadlines (including anonymously, masked at the Postgres `public_deadlines` view layer) and earn Prestige (`30` auto-publishes).

## Non-Negotiable Product & Security Invariants

- Read-only public board queries always read from `public_deadlines`, never `deadlines` directly.
- Role separation (`User`, `Moderator`, `Admin`) and out-of-band Admin promotion remain strictly enforced.
- Zero-secret **Local Demo Mode** (`src/lib/data/demo-seed.ts` + `demo-store.ts`) must stay in sync for offline development.
