-- Only create public.profiles rows for allowlisted emails,
-- backfill profiles automatically when an existing auth user gets allowlisted later,
-- and remove any pre-existing unallowlisted ghost profile rows.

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

  if not found then
    return new;
  end if;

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

create or replace function private.sync_profile_for_allowlisted_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user record;
  v_name text;
  v_first text;
begin
  select id, raw_user_meta_data
  into v_user
  from auth.users
  where lower(email) = new.email
  order by created_at asc
  limit 1;

  if not found then
    return new;
  end if;

  v_name := coalesce(
    v_user.raw_user_meta_data ->> 'full_name',
    v_user.raw_user_meta_data ->> 'name',
    split_part(new.email, '@', 1)
  );

  v_first := coalesce(
    nullif(trim(v_user.raw_user_meta_data ->> 'given_name'), ''),
    nullif(split_part(trim(v_name), ' ', 1), ''),
    'there'
  );

  insert into public.profiles (id, email, display_name, first_name, avatar_url, track, role)
  values (
    v_user.id,
    new.email,
    v_name,
    v_first,
    v_user.raw_user_meta_data ->> 'avatar_url',
    new.default_track,
    new.default_role
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = excluded.display_name,
        first_name = coalesce(public.profiles.first_name, excluded.first_name),
        avatar_url = excluded.avatar_url;

  return new;
end;
$$;

drop trigger if exists trg_sync_profile_on_allowlist_insert on public.block_allowlist;
create trigger trg_sync_profile_on_allowlist_insert
  after insert on public.block_allowlist
  for each row execute function private.sync_profile_for_allowlisted_email();

revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.sync_profile_for_allowlisted_email() from public, anon, authenticated;

-- Clean up any existing unallowlisted ghost profile rows
delete from public.profiles p
where not exists (
  select 1 from public.block_allowlist b where b.email = p.email
);
