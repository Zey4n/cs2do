-- Student onboarding: first_name greeting, onboarding semester tracking,
-- and per-semester enrolled courses with optional lab section labels.

alter table public.profiles
  add column if not exists first_name text,
  add column if not exists onboarding_semester_id uuid references public.semesters(id) on delete set null;

-- Backfill first_name for any already-signed-in users
update public.profiles p
set first_name = coalesce(
  nullif(trim(u.raw_user_meta_data ->> 'given_name'), ''),
  nullif(split_part(trim(p.display_name), ' ', 1), '')
)
from auth.users u
where u.id = p.id
  and p.first_name is null;

-- Update handle_new_user trigger to capture given_name on sign-in
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(coalesce(new.email, ''));
  v_allow record;
  v_name text;
  v_first text;
begin
  select default_track, default_role into v_allow
  from public.block_allowlist
  where email = v_email;

  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(v_email, '@', 1)
  );

  v_first := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'given_name'), ''),
    nullif(split_part(trim(v_name), ' ', 1), ''),
    'there'
  );

  insert into public.profiles (id, email, display_name, first_name, avatar_url, track, role)
  values (
    new.id,
    v_email,
    v_name,
    v_first,
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce(v_allow.default_track, 'both'),
    coalesce(v_allow.default_role, 'student')
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = excluded.display_name,
        first_name = coalesce(public.profiles.first_name, excluded.first_name),
        avatar_url = excluded.avatar_url;

  return new;
end;
$$;

-- User enrolled courses per semester (with optional lab section label)
create table if not exists public.user_courses (
  user_id uuid not null references public.profiles(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  section_label text,
  created_at timestamptz not null default now(),
  primary key (user_id, semester_id, course_id)
);

create index if not exists idx_user_courses_user_sem
  on public.user_courses (user_id, semester_id);

alter table public.user_courses enable row level security;

create policy "Users view own enrollments or moderators view all"
  on public.user_courses for select
  to authenticated
  using (user_id = auth.uid() or public.is_moderator());

create policy "Users insert own enrollments"
  on public.user_courses for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users update own enrollments"
  on public.user_courses for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users delete own enrollments"
  on public.user_courses for delete
  to authenticated
  using (user_id = auth.uid());
