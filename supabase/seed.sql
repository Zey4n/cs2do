-- CS2DO Seed Data: 2nd Semester AY 2026-2027 (UP Manila BSCS)
-- Major courses only (GEs and PEs intentionally excluded)

insert into public.semesters (id, name, is_active, starts_at, ends_at)
values (
  '20270118-0000-4000-8000-000000000001',
  '2nd Sem AY 2026-2027',
  true,
  '2027-01-18',
  '2027-05-15'
)
on conflict (name) do update
  set is_active = true,
      starts_at = excluded.starts_at,
      ends_at = excluded.ends_at;

-- Verified 2nd Year 2nd Sem Major Courses (from BSCS-Curriculum-2018.pdf & StatComp Track PDF)
insert into public.courses (semester_id, code, nickname, title, track, color_token, sort_order, is_active)
values
  -- Shared across both tracks
  ('20270118-0000-4000-8000-000000000001', 'CMSC 121', 'Web', 'Web Programming', 'both', 'maroon', 1, true),

  -- Statistical Computing (StatComp) Track
  ('20270118-0000-4000-8000-000000000001', 'CMSC 171', 'Ethics', 'Ethical & Social Issues in Computer Science', 'statcomp', 'slate', 2, true),
  ('20270118-0000-4000-8000-000000000001', 'CMSC 130', 'Logic', 'Logic Design & Digital Computer Circuits', 'statcomp', 'amber', 3, true),
  ('20270118-0000-4000-8000-000000000001', 'CMSC 125', 'OS', 'Operating Systems', 'statcomp', 'indigo', 4, true),
  ('20270118-0000-4000-8000-000000000001', 'Stat 122', 'Bayes', 'Applied Bayesian Inferential Models', 'statcomp', 'teal', 5, true),
  ('20270118-0000-4000-8000-000000000001', 'Math 120', 'LinAlg', 'Linear Algebra', 'statcomp', 'emerald', 6, true),

  -- Health Informatics (HI) Track
  ('20270118-0000-4000-8000-000000000001', 'Stat 121', 'Prob', 'Applied Probability Models', 'hi', 'cyan', 7, true),
  ('20270118-0000-4000-8000-000000000001', 'CMSC 124', 'PL', 'Design & Implementation of Programming Languages', 'hi', 'violet', 8, true),
  ('20270118-0000-4000-8000-000000000001', 'CMSC 127', 'DB', 'Database Systems', 'hi', 'blue', 9, true),
  ('20270118-0000-4000-8000-000000000001', 'CMSC 135', 'COA', 'Computer Organization & Architecture', 'hi', 'orange', 10, true)
on conflict (semester_id, code) do update
  set nickname = excluded.nickname,
      title = excluded.title,
      track = excluded.track,
      color_token = excluded.color_token,
      sort_order = excluded.sort_order,
      is_active = excluded.is_active;

-- Note: Replace or extend block_allowlist emails via the Admin Console (/admin)
-- or directly in SQL before production launch.
