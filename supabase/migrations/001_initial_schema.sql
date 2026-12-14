-- CS2DO Initial Schema, RLS Policies, Anonymity View, and Prestige Triggers
-- Target: Supabase (PostgreSQL 15+)

create extension if not exists pgcrypto;

-- 1. Enums
do $$ begin
  create type track_type as enum ('statcomp', 'hi', 'both');
exception when duplicate_object then null; end $$;

do $$ begin
  create type user_role as enum ('student', 'block_rep', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type deadline_category as enum ('task', 'exam', 'activity', 'academic', 'holiday', 'suspension');
exception when duplicate_object then null; end $$;

do $$ begin
  create type date_precision as enum ('exact', 'range', 'approximate', 'tba');
exception when duplicate_object then null; end $$;

do $$ begin
  create type submission_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

-- 2. Tables
create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default false,
  starts_at date,
  ends_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.block_allowlist (
  email text primary key check (email = lower(email) and email like '%@up.edu.ph'),
  default_track track_type not null default 'both',
  default_role user_role not null default 'student',
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  avatar_url text,
  track track_type not null default 'both',
  role user_role not null default 'student',
  prestige_score integer not null default 0 check (prestige_score >= 0),
  manual_trusted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters(id) on delete cascade,
  code text not null,
  nickname text,
  title text not null,
  track track_type not null,
  color_token text not null default 'slate',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  unique (semester_id, code)
);

create table if not exists public.deadlines (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null,
  group_label text,
  section_label text,
  description text,
  category deadline_category not null default 'task',
  track track_type not null default 'both',
  date_precision date_precision not null default 'exact',
  start_at timestamptz,
  end_at timestamptz,
  is_all_day boolean not null default true,
  custom_date_text text,
  reference_url text,
  is_anonymous boolean not null default false,
  status submission_status not null default 'pending',
  rejection_reason text,
  created_by uuid references public.profiles(id) on delete cascade,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deadlines_date_required_unless_tba check (
    date_precision = 'tba' or start_at is not null
  )
);

create index if not exists idx_deadlines_semester_status on public.deadlines (semester_id, status);
create index if not exists idx_deadlines_start_at on public.deadlines (start_at);
create index if not exists idx_deadlines_created_by_status on public.deadlines (created_by, status);

-- 3. Public Safe View (Database-Layer Anonymity)
-- Public queries MUST read from this view, never directly from public.deadlines.
create or replace view public.public_deadlines
with (security_invoker = false) as
select
  d.id,
  d.semester_id,
  d.course_id,
  d.title,
  d.group_label,
  d.section_label,
  d.description,
  d.category,
  d.track,
  d.date_precision,
  d.start_at,
  d.end_at,
  d.is_all_day,
  d.custom_date_text,
  d.reference_url,
  d.is_anonymous,
  d.created_at,
  d.updated_at,
  case
    when d.is_anonymous then 'Anonymous'
    when d.created_by is null then 'UPM Academic Calendar'
    else p.display_name
  end as author_display_name,
  case when d.is_anonymous then null else p.avatar_url end as author_avatar_url
from public.deadlines d
left join public.profiles p on p.id = d.created_by
where d.status = 'approved';

grant select on public.public_deadlines to anon, authenticated;

-- 4. Security & Helper Functions
create or replace function public.current_user_email()
returns text
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function public.is_email_allowlisted(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.block_allowlist b
    where b.email = lower(coalesce(p_email, ''))
      and lower(coalesce(p_email, '')) like '%@up.edu.ph'
  );
$$;

create or replace function public.current_user_role()
returns user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'block_rep')
  );
$$;

create or replace function public.is_user_trusted(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = p_user_id
      and (
        p.role in ('admin', 'block_rep')
        or p.manual_trusted = true
        or p.prestige_score >= 30
      )
  );
$$;

-- 5. Triggers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_deadlines_updated_at on public.deadlines;
create trigger trg_deadlines_updated_at
  before update on public.deadlines
  for each row execute function public.set_updated_at();

-- Sync new Google auth user into profiles using block_allowlist defaults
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
begin
  select default_track, default_role into v_allow
  from public.block_allowlist
  where email = v_email;

  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(v_email, '@', 1)
  );

  insert into public.profiles (id, email, display_name, avatar_url, track, role)
  values (
    new.id,
    v_email,
    v_name,
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce(v_allow.default_track, 'both'),
    coalesce(v_allow.default_role, 'student')
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = excluded.display_name,
        avatar_url = excluded.avatar_url;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enforce allowlist, pending spam cap (max 5), and server-derived approval status
create or replace function public.enforce_deadline_insert_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_pending_count integer;
  v_trusted boolean;
begin
  -- Allow system/SQL seeding when auth.uid() and created_by are both null
  if auth.uid() is null and new.created_by is null then
    new.status := 'approved';
    new.rejection_reason := null;
    return new;
  end if;

  -- Force ownership to authenticated user unless service role is seeding
  if auth.uid() is not null then
    new.created_by := auth.uid();
  end if;

  select email into v_email from public.profiles where id = new.created_by;
  if v_email is null or not public.is_email_allowlisted(v_email) then
    raise exception 'Only allowlisted @up.edu.ph block members can submit deadlines.';
  end if;

  v_trusted := public.is_user_trusted(new.created_by);

  if not v_trusted then
    select count(*) into v_pending_count
    from public.deadlines
    where created_by = new.created_by
      and status = 'pending';

    if v_pending_count >= 5 then
      raise exception 'Pending submission limit reached (max 5 pending deadlines).';
    end if;

    new.status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
  else
    new.status := 'approved';
    new.reviewed_by := new.created_by;
    new.reviewed_at := now();
  end if;

  new.rejection_reason := null;
  return new;
end;
$$;

drop trigger if exists trg_enforce_deadline_insert_rules on public.deadlines;
create trigger trg_enforce_deadline_insert_rules
  before insert on public.deadlines
  for each row execute function public.enforce_deadline_insert_rules();

-- Prevent students from escalating their own role, prestige_score, or manual_trusted
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_moderator() then
    if new.role is distinct from old.role
       or new.prestige_score is distinct from old.prestige_score
       or new.manual_trusted is distinct from old.manual_trusted
       or new.email is distinct from old.email then
      raise exception 'Forbidden: cannot modify protected profile fields.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_privilege_escalation on public.profiles;
create trigger trg_prevent_profile_privilege_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 6. Moderation RPC (Atomic Status + Prestige Update)
create or replace function public.review_deadline(
  p_deadline_id uuid,
  p_decision submission_status,
  p_reason text default null
)
returns public.deadlines
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.deadlines;
  v_delta integer := 0;
begin
  if not public.is_moderator() then
    raise exception 'Only admins and block reps can review deadlines.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.';
  end if;

  select * into v_row from public.deadlines where id = p_deadline_id for update;
  if not found then
    raise exception 'Deadline not found.';
  end if;

  if v_row.status = 'pending' and p_decision = 'approved' then
    v_delta := 10;
  elsif (v_row.status = 'pending' or v_row.status = 'approved') and p_decision = 'rejected' then
    v_delta := -15;
  end if;

  update public.deadlines
  set status = p_decision,
      rejection_reason = case when p_decision = 'rejected' then nullif(trim(p_reason), '') else null end,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_deadline_id
  returning * into v_row;

  if v_delta <> 0 then
    update public.profiles
    set prestige_score = greatest(0, prestige_score + v_delta)
    where id = v_row.created_by;
  end if;

  return v_row;
end;
$$;

grant execute on function public.review_deadline(uuid, submission_status, text) to authenticated;

-- 7. Row-Level Security (RLS)
alter table public.semesters enable row level security;
alter table public.block_allowlist enable row level security;
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.deadlines enable row level security;

-- Semesters
create policy "Semesters are publicly readable"
  on public.semesters for select
  using (true);

create policy "Moderators manage semesters"
  on public.semesters for all
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

-- Courses
create policy "Courses are publicly readable"
  on public.courses for select
  using (true);

create policy "Moderators manage courses"
  on public.courses for all
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

-- Block Allowlist
create policy "Users can check their own allowlist entry"
  on public.block_allowlist for select
  to authenticated
  using (email = public.current_user_email() or public.is_moderator());

create policy "Moderators manage allowlist"
  on public.block_allowlist for all
  to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

-- Profiles
create policy "Users view own profile or moderators view all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_moderator());

create policy "Users update own safe profile fields"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_moderator())
  with check (id = auth.uid() or public.is_moderator());

-- Deadlines (NO public direct SELECT; public reads use public_deadlines view)
create policy "Authors view own submissions and moderators view all"
  on public.deadlines for select
  to authenticated
  using (created_by = auth.uid() or public.is_moderator());

create policy "Allowlisted users can submit deadlines"
  on public.deadlines for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and public.is_email_allowlisted(public.current_user_email())
  );

create policy "Authors edit own pending/trusted or moderators edit any"
  on public.deadlines for update
  to authenticated
  using (
    public.is_moderator()
    or (
      created_by = auth.uid()
      and (status = 'pending' or public.is_user_trusted(auth.uid()))
    )
  )
  with check (
    public.is_moderator()
    or (
      created_by = auth.uid()
      and (status = 'pending' or public.is_user_trusted(auth.uid()))
    )
  );

create policy "Authors delete own pending/trusted or moderators delete any"
  on public.deadlines for delete
  to authenticated
  using (
    public.is_moderator()
    or (
      created_by = auth.uid()
      and (status = 'pending' or public.is_user_trusted(auth.uid()))
    )
  );
