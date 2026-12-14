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

-- Official UPM 2nd Semester AY 2026-2027 Academic Milestones & Holidays
-- (from References/UPM Calendar 2026-2027.pdf)
insert into public.deadlines (
  semester_id, course_id, title, description, category, track,
  date_precision, start_at, end_at, is_all_day, is_anonymous, status, created_by
)
select
  '20270118-0000-4000-8000-000000000001'::uuid,
  null::uuid,
  v.title,
  v.description,
  v.category::deadline_category,
  'both'::track_type,
  v.date_precision::date_precision,
  v.start_at::timestamptz,
  v.end_at::timestamptz,
  true,
  false,
  'approved'::submission_status,
  null::uuid
from (
  values
    ('General Registration (Other Students)', 'Official UP Manila General Registration window for continuing students.', 'academic', 'range', '2027-01-12T00:00:00+08:00', '2027-01-15T23:59:59+08:00'),
    ('Start of Classes (2nd Semester AY 2026–2027)', 'First day of classes for Second Semester 2027.', 'academic', 'exact', '2027-01-18T00:00:00+08:00', null),
    ('Chinese Lunar New Year', 'Official holiday listed in UPM Academic Calendar 2026–2027.', 'holiday', 'exact', '2027-02-06T00:00:00+08:00', null),
    ('Mid-Semester', 'Mid-semester checkpoint for 2nd Sem 2027.', 'academic', 'exact', '2027-03-16T00:00:00+08:00', null),
    ('Reading / Wellness Break', 'UP Manila Reading/Wellness Break prior to Holy Week.', 'academic', 'range', '2027-03-22T00:00:00+08:00', '2027-03-24T23:59:59+08:00'),
    ('Maundy Thursday', 'Holy Week holiday.', 'holiday', 'exact', '2027-03-25T00:00:00+08:00', null),
    ('Good Friday', 'Holy Week holiday.', 'holiday', 'exact', '2027-03-26T00:00:00+08:00', null),
    ('Black Saturday', 'Holy Week holiday.', 'holiday', 'exact', '2027-03-27T00:00:00+08:00', null),
    ('Araw ng Kagitingan', 'Regular national holiday.', 'holiday', 'exact', '2027-04-09T00:00:00+08:00', null),
    ('Deadline for Dropping Subjects', 'Last day to file dropping of subjects.', 'academic', 'exact', '2027-04-14T23:59:00+08:00', null),
    ('Deadline for Filing Leave of Absence (LOA)', 'Last day to file LOA for enrolled and non-enrolled students.', 'academic', 'exact', '2027-04-23T23:59:00+08:00', null),
    ('Labor Day', 'Regular national holiday.', 'holiday', 'exact', '2027-05-01T00:00:00+08:00', null),
    ('End of Classes', 'Last day of regular classes for 2nd Sem 2027.', 'academic', 'exact', '2027-05-07T00:00:00+08:00', null),
    ('Integration Period', 'Reading/integration day before final examinations.', 'academic', 'exact', '2027-05-08T00:00:00+08:00', null),
    ('Final Examination (Other Students)', 'Final examination period for non-graduating students.', 'academic', 'range', '2027-05-12T00:00:00+08:00', '2027-05-15T23:59:59+08:00'),
    ('Deadline for Submission of Grades (Other Students)', 'Faculty deadline for grade submission.', 'academic', 'exact', '2027-05-22T00:00:00+08:00', null)
) as v(title, description, category, date_precision, start_at, end_at)
where not exists (
  select 1 from public.deadlines d
  where d.semester_id = '20270118-0000-4000-8000-000000000001'::uuid
    and d.course_id is null
    and d.title = v.title
);
