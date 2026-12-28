-- Make removing a member from the allowlist safe and undoable.
--
-- 1. Deadlines they posted stay on the board.
-- 2. Everything else they had is saved for 30 days, so an accidental removal
--    can be undone from the Moderation page or by adding the email again.
--
-- Safe to run more than once. It does not change any existing rows.

-- ---------------------------------------------------------------------------
-- 1. Keep posted deadlines
-- ---------------------------------------------------------------------------
-- Removing an allowlist email deletes the member's profile (009), and
-- deadlines.created_by cascaded from profiles, so their posts were deleted too.
--
-- created_by and reviewed_by now keep the auth user id without a foreign key:
--   * The insert trigger already sets created_by from auth.uid() and requires a
--     matching allowlisted profile.
--   * ON DELETE SET NULL would mislabel posts, because a null created_by means
--     "UPM Academic Calendar", and would mark every reviewed post as updated.
--   * profiles.id is the auth user id, so names return if a member is restored.

alter table public.deadlines
  drop constraint if exists deadlines_created_by_fkey,
  drop constraint if exists deadlines_reviewed_by_fkey;

-- Same view as 012, with a neutral author name when the profile is gone.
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
    else coalesce(p.display_name, 'Blockmate')
  end as author_display_name,
  case
    when d.is_anonymous then null
    else p.avatar_url
  end as author_avatar_url,
  d.update_history
from public.deadlines d
left join public.profiles p on p.id = d.created_by
where d.status = 'approved';

grant select on public.public_deadlines to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Save removed members for 30 days
-- ---------------------------------------------------------------------------
-- Kept in the private schema because it includes items marked as done, which
-- Moderators and Admins must not be able to read.

create table if not exists private.removed_members (
  email text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  display_name text,
  role public.user_role not null,
  allowlist_entry jsonb not null,
  profile jsonb,
  courses jsonb not null default '[]'::jsonb,
  completions jsonb not null default '[]'::jsonb,
  removed_at timestamptz not null default now()
);

create index if not exists idx_removed_members_user_id
  on private.removed_members (user_id);

alter table private.removed_members enable row level security;
revoke all on private.removed_members from public, anon, authenticated;

-- Replaces 009: saves the member before deleting their profile.
create or replace function private.delete_profile_on_allowlist_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_has_profile boolean;
begin
  if old.default_role = 'admin' then
    return old;
  end if;

  select * into v_profile
  from public.profiles
  where lower(email) = lower(old.email)
    and role <> 'admin';
  v_has_profile := found;

  insert into private.removed_members (
    email, user_id, display_name, role,
    allowlist_entry, profile, courses, completions, removed_at
  )
  values (
    lower(old.email),
    case when v_has_profile then v_profile.id end,
    case when v_has_profile then v_profile.display_name end,
    case when v_has_profile then v_profile.role else old.default_role end,
    to_jsonb(old),
    case when v_has_profile then to_jsonb(v_profile) end,
    coalesce(
      (select jsonb_agg(to_jsonb(c)) from public.user_courses c
       where v_has_profile and c.user_id = v_profile.id),
      '[]'::jsonb
    ),
    coalesce(
      (select jsonb_agg(to_jsonb(c)) from public.user_deadline_completions c
       where v_has_profile and c.user_id = v_profile.id),
      '[]'::jsonb
    ),
    now()
  )
  on conflict (email) do update
    set user_id = excluded.user_id,
        display_name = excluded.display_name,
        role = excluded.role,
        allowlist_entry = excluded.allowlist_entry,
        profile = excluded.profile,
        courses = excluded.courses,
        completions = excluded.completions,
        removed_at = excluded.removed_at;

  if v_has_profile then
    delete from public.profiles where id = v_profile.id;
  end if;

  delete from private.removed_members
  where removed_at < now() - interval '30 days';

  if auth.uid() is not null then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
    values (
      auth.uid(),
      'remove_allowlist_member',
      'block_allowlist',
      old.email,
      jsonb_build_object('email', old.email, 'profile_removed', v_has_profile)
    );
  end if;

  return old;
end;
$$;

revoke all on function private.delete_profile_on_allowlist_delete() from public, anon, authenticated;

-- Adding the email again, in any way, brings the member's data back.
-- The role always comes from the new allowlist entry, whose access rules decide
-- who may add a Moderator.
create or replace function private.restore_profile_on_allowlist_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_saved private.removed_members;
  v_profile public.profiles;
begin
  delete from private.removed_members
  where email = lower(new.email)
  returning * into v_saved;

  if not found
     or v_saved.user_id is null
     or v_saved.removed_at < now() - interval '30 days' then
    return new;
  end if;

  v_profile := jsonb_populate_record(null::public.profiles, v_saved.profile);
  v_profile.role := new.default_role;
  if not exists (
    select 1 from public.semesters where id = v_profile.onboarding_semester_id
  ) then
    v_profile.onboarding_semester_id := null;
  end if;

  insert into public.profiles select v_profile.* on conflict do nothing;
  if not found then
    return new;
  end if;

  insert into public.user_courses
  select c.*
  from jsonb_populate_recordset(null::public.user_courses, v_saved.courses) c
  where exists (select 1 from public.courses x where x.id = c.course_id)
  on conflict do nothing;

  insert into public.user_deadline_completions
  select c.*
  from jsonb_populate_recordset(
    null::public.user_deadline_completions, v_saved.completions
  ) c
  where exists (select 1 from public.deadlines d where d.id = c.deadline_id)
  on conflict do nothing;

  if auth.uid() is not null then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
    values (
      auth.uid(),
      'restore_allowlist_member',
      'block_allowlist',
      new.email,
      jsonb_build_object('email', new.email)
    );
  end if;

  return new;
end;
$$;

revoke all on function private.restore_profile_on_allowlist_insert() from public, anon, authenticated;

drop trigger if exists trg_restore_profile_on_allowlist_insert on public.block_allowlist;
create trigger trg_restore_profile_on_allowlist_insert
  after insert on public.block_allowlist
  for each row execute function private.restore_profile_on_allowlist_insert();

-- ---------------------------------------------------------------------------
-- Functions used by the Moderation page
-- ---------------------------------------------------------------------------
-- Same rule as the allowlist: Moderators manage Users, Admins also manage
-- Moderators.

create or replace function public.list_removed_members()
returns table (
  email text,
  display_name text,
  role public.user_role,
  removed_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not private.is_moderator() then
    raise exception 'Only Moderators and Admins can view removed members.';
  end if;

  delete from private.removed_members r
  where r.removed_at < now() - interval '30 days';

  return query
  select r.email, r.display_name, r.role, r.removed_at
  from private.removed_members r
  where private.is_admin() or r.role = 'student'
  order by r.removed_at desc;
end;
$$;

create or replace function public.restore_removed_member(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_saved private.removed_members;
  v_entry public.block_allowlist;
begin
  select * into v_saved
  from private.removed_members
  where email = lower(trim(p_email))
    and removed_at >= now() - interval '30 days'
    and (
      private.is_admin()
      or (private.is_moderator() and role = 'student')
    );

  if not found then
    raise exception 'This member can no longer be restored.';
  end if;

  v_entry := jsonb_populate_record(
    null::public.block_allowlist, v_saved.allowlist_entry
  );
  v_entry.default_role := v_saved.role;
  if not exists (select 1 from auth.users where id = v_entry.added_by) then
    v_entry.added_by := null;
  end if;

  insert into public.block_allowlist select v_entry.*;
end;
$$;

create or replace function public.forget_removed_member(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from private.removed_members
  where email = lower(trim(p_email))
    and (
      private.is_admin()
      or (private.is_moderator() and role = 'student')
    );

  if not found then
    raise exception 'This saved copy was already deleted.';
  end if;
end;
$$;

revoke all on function public.list_removed_members() from public, anon;
revoke all on function public.restore_removed_member(text) from public, anon;
revoke all on function public.forget_removed_member(text) from public, anon;
grant execute on function public.list_removed_members() to authenticated;
grant execute on function public.restore_removed_member(text) to authenticated;
grant execute on function public.forget_removed_member(text) to authenticated;

-- Let the API see the new functions right away.
notify pgrst, 'reload schema';
