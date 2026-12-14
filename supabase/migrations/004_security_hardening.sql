-- CS2DO Security & Performance Hardening Migration
-- 1. Move internal helper & trigger functions to private schema (removes PostgREST /rpc exposure)
-- 2. Separate admin vs block_rep privileges & guard deadline status updates
-- 3. Add audit_logs, single-active-semester constraint, http(s) check, and FK indexes
-- 4. Optimize RLS policies with (select auth.uid()) and non-overlapping permissive policies

-- 1. Private helper schema
create schema if not exists private;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.current_user_email()
returns text
language sql
stable
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function private.is_email_allowlisted(p_email text)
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
  );
$$;

create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function private.is_admin()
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
      and p.role = 'admin'
  );
$$;

create or replace function private.is_moderator()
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

create or replace function private.is_user_trusted(p_user_id uuid)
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

revoke all on function private.current_user_email() from public, anon;
revoke all on function private.is_email_allowlisted(text) from public, anon;
revoke all on function private.current_user_role() from public, anon;
revoke all on function private.is_admin() from public, anon;
revoke all on function private.is_moderator() from public, anon;
revoke all on function private.is_user_trusted(uuid) from public, anon;

grant execute on function private.current_user_email() to authenticated;
grant execute on function private.is_email_allowlisted(text) to authenticated;
grant execute on function private.current_user_role() to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_moderator() to authenticated;
grant execute on function private.is_user_trusted(uuid) to authenticated;

-- 2. Audit logs table (written only via SECURITY DEFINER functions)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_actor_id on public.audit_logs (actor_id);

alter table public.audit_logs enable row level security;

drop policy if exists "Moderators view audit logs" on public.audit_logs;
create policy "Moderators view audit logs"
  on public.audit_logs for select
  to authenticated
  using (private.is_moderator());

-- 3. Integrity constraints & covering FK indexes
create unique index if not exists idx_semesters_single_active
  on public.semesters (is_active)
  where is_active = true;

alter table public.deadlines
  drop constraint if exists deadlines_reference_url_http_check;

alter table public.deadlines
  add constraint deadlines_reference_url_http_check
  check (reference_url is null or reference_url ~* '^https?://');

create index if not exists idx_block_allowlist_added_by on public.block_allowlist (added_by);
create index if not exists idx_deadlines_course_id on public.deadlines (course_id);
create index if not exists idx_deadlines_reviewed_by on public.deadlines (reviewed_by);
create index if not exists idx_profiles_onboarding_semester_id on public.profiles (onboarding_semester_id);
create index if not exists idx_user_courses_course_id on public.user_courses (course_id);
create index if not exists idx_user_courses_semester_id on public.user_courses (semester_id);

-- 4. Trigger functions in private schema
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_deadlines_updated_at on public.deadlines;
create trigger trg_deadlines_updated_at
  before update on public.deadlines
  for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.enforce_deadline_insert_rules()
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
  if auth.uid() is null and new.created_by is null then
    new.status := 'approved';
    new.rejection_reason := null;
    return new;
  end if;

  if auth.uid() is not null then
    new.created_by := auth.uid();
  end if;

  select email into v_email from public.profiles where id = new.created_by;
  if v_email is null or not private.is_email_allowlisted(v_email) then
    raise exception 'Only allowlisted block members can submit deadlines.';
  end if;

  v_trusted := private.is_user_trusted(new.created_by);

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
  for each row execute function private.enforce_deadline_insert_rules();

create or replace function private.prevent_deadline_status_tampering()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not private.is_moderator() then
    if new.status is distinct from old.status
       or new.created_by is distinct from old.created_by
       or new.reviewed_by is distinct from old.reviewed_by
       or new.reviewed_at is distinct from old.reviewed_at
       or new.rejection_reason is distinct from old.rejection_reason then
      raise exception 'Forbidden: cannot modify moderation status or ownership fields.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_deadline_status_tampering on public.deadlines;
create trigger trg_prevent_deadline_status_tampering
  before update on public.deadlines
  for each row execute function private.prevent_deadline_status_tampering();

create or replace function private.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('cs2do.review_prestige_update', true) = '1'
     and new.role is not distinct from old.role
     and new.manual_trusted is not distinct from old.manual_trusted
     and new.email is not distinct from old.email then
    return new;
  end if;

  if auth.uid() is not null and not private.is_admin() then
    if new.role is distinct from old.role
       or new.prestige_score is distinct from old.prestige_score
       or new.manual_trusted is distinct from old.manual_trusted
       or new.email is distinct from old.email then
      raise exception 'Forbidden: only admins can modify protected profile fields.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_privilege_escalation on public.profiles;
create trigger trg_prevent_profile_privilege_escalation
  before update on public.profiles
  for each row execute function private.prevent_profile_privilege_escalation();

revoke all on function private.set_updated_at() from public, anon, authenticated;
revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.enforce_deadline_insert_rules() from public, anon, authenticated;
revoke all on function private.prevent_deadline_status_tampering() from public, anon, authenticated;
revoke all on function private.prevent_profile_privilege_escalation() from public, anon, authenticated;

-- 5. Hardened moderation RPC with prestige GUC flag & audit log
create or replace function public.review_deadline(
  p_deadline_id uuid,
  p_decision public.submission_status,
  p_reason text default null
)
returns public.deadlines
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.deadlines;
  v_prev_status public.submission_status;
  v_delta integer := 0;
begin
  if not private.is_moderator() then
    raise exception 'Only admins and block reps can review deadlines.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.';
  end if;

  select * into v_row from public.deadlines where id = p_deadline_id for update;
  if not found then
    raise exception 'Deadline not found.';
  end if;

  v_prev_status := v_row.status;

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

  if v_delta <> 0 and v_row.created_by is not null then
    perform set_config('cs2do.review_prestige_update', '1', true);
    update public.profiles
    set prestige_score = greatest(0, prestige_score + v_delta)
    where id = v_row.created_by;
    perform set_config('cs2do.review_prestige_update', '0', true);
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    auth.uid(),
    'deadline_' || p_decision::text,
    'deadline',
    p_deadline_id::text,
    jsonb_build_object(
      'previous_status', v_prev_status,
      'new_status', p_decision,
      'prestige_delta', v_delta,
      'reason', nullif(trim(p_reason), '')
    )
  );

  return v_row;
end;
$$;

revoke all on function public.review_deadline(uuid, public.submission_status, text) from public, anon;
grant execute on function public.review_deadline(uuid, public.submission_status, text) to authenticated;

-- 6. Rebuild RLS policies cleanly ((select auth.uid()), no overlapping permissive SELECT policies, admin vs moderator split)

-- Semesters
drop policy if exists "Semesters are publicly readable" on public.semesters;
drop policy if exists "Moderators manage semesters" on public.semesters;
drop policy if exists "Admins insert semesters" on public.semesters;
drop policy if exists "Admins update semesters" on public.semesters;
drop policy if exists "Admins delete semesters" on public.semesters;

create policy "Semesters are publicly readable"
  on public.semesters for select
  using (true);

create policy "Admins insert semesters"
  on public.semesters for insert
  to authenticated
  with check (private.is_admin());

create policy "Admins update semesters"
  on public.semesters for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

create policy "Admins delete semesters"
  on public.semesters for delete
  to authenticated
  using (private.is_admin());

-- Courses
drop policy if exists "Courses are publicly readable" on public.courses;
drop policy if exists "Moderators manage courses" on public.courses;
drop policy if exists "Moderators insert courses" on public.courses;
drop policy if exists "Moderators update courses" on public.courses;
drop policy if exists "Moderators delete courses" on public.courses;

create policy "Courses are publicly readable"
  on public.courses for select
  using (true);

create policy "Moderators insert courses"
  on public.courses for insert
  to authenticated
  with check (private.is_moderator());

create policy "Moderators update courses"
  on public.courses for update
  to authenticated
  using (private.is_moderator())
  with check (private.is_moderator());

create policy "Moderators delete courses"
  on public.courses for delete
  to authenticated
  using (private.is_moderator());

-- Block Allowlist
drop policy if exists "Users can check their own allowlist entry" on public.block_allowlist;
drop policy if exists "Moderators manage allowlist" on public.block_allowlist;
drop policy if exists "Admins insert allowlist" on public.block_allowlist;
drop policy if exists "Admins update allowlist" on public.block_allowlist;
drop policy if exists "Admins delete allowlist" on public.block_allowlist;

create policy "Users can check their own allowlist entry"
  on public.block_allowlist for select
  to authenticated
  using (email = private.current_user_email() or private.is_moderator());

create policy "Admins insert allowlist"
  on public.block_allowlist for insert
  to authenticated
  with check (private.is_admin());

create policy "Admins update allowlist"
  on public.block_allowlist for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

create policy "Admins delete allowlist"
  on public.block_allowlist for delete
  to authenticated
  using (private.is_admin());

-- Profiles
drop policy if exists "Users view own profile or moderators view all" on public.profiles;
drop policy if exists "Users update own safe profile fields" on public.profiles;

create policy "Users view own profile or moderators view all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or private.is_moderator());

create policy "Users update own safe profile fields"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or private.is_admin())
  with check (id = (select auth.uid()) or private.is_admin());

-- Deadlines
drop policy if exists "Authors view own submissions and moderators view all" on public.deadlines;
drop policy if exists "Allowlisted users can submit deadlines" on public.deadlines;
drop policy if exists "Authors edit own pending/trusted or moderators edit any" on public.deadlines;
drop policy if exists "Authors delete own pending/trusted or moderators delete any" on public.deadlines;

create policy "Authors view own submissions and moderators view all"
  on public.deadlines for select
  to authenticated
  using (created_by = (select auth.uid()) or private.is_moderator());

create policy "Allowlisted users can submit deadlines"
  on public.deadlines for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and private.is_email_allowlisted(private.current_user_email())
  );

create policy "Authors edit own pending/trusted or moderators edit any"
  on public.deadlines for update
  to authenticated
  using (
    private.is_moderator()
    or (
      created_by = (select auth.uid())
      and (status = 'pending' or private.is_user_trusted((select auth.uid())))
    )
  )
  with check (
    private.is_moderator()
    or (
      created_by = (select auth.uid())
      and (status = 'pending' or private.is_user_trusted((select auth.uid())))
    )
  );

create policy "Authors delete own pending/trusted or moderators delete any"
  on public.deadlines for delete
  to authenticated
  using (
    private.is_moderator()
    or (
      created_by = (select auth.uid())
      and (status = 'pending' or private.is_user_trusted((select auth.uid())))
    )
  );

-- User Courses
drop policy if exists "Users view own enrollments or moderators view all" on public.user_courses;
drop policy if exists "Users insert own enrollments" on public.user_courses;
drop policy if exists "Users update own enrollments" on public.user_courses;
drop policy if exists "Users delete own enrollments" on public.user_courses;

create policy "Users view own enrollments or moderators view all"
  on public.user_courses for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_moderator());

create policy "Users insert own enrollments"
  on public.user_courses for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and private.is_email_allowlisted(private.current_user_email())
  );

create policy "Users update own enrollments"
  on public.user_courses for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and private.is_email_allowlisted(private.current_user_email())
  )
  with check (
    user_id = (select auth.uid())
    and private.is_email_allowlisted(private.current_user_email())
  );

create policy "Users delete own enrollments"
  on public.user_courses for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 7. Drop legacy exposed functions from public schema
drop function if exists public.current_user_email();
drop function if exists public.is_email_allowlisted(text);
drop function if exists public.current_user_role();
drop function if exists public.is_moderator();
drop function if exists public.is_user_trusted(uuid);
drop function if exists public.set_updated_at();
drop function if exists public.handle_new_user();
drop function if exists public.enforce_deadline_insert_rules();
drop function if exists public.prevent_profile_privilege_escalation();
