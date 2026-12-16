-- Default first_name to the user's full first name (multi-word given_name
-- or display_name without trailing surname / single-letter middle initial).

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
    nullif(
      trim(
        regexp_replace(
          regexp_replace(trim(v_name), '\s+\S+$', ''),
          '\s+[A-Za-z]\.?$',
          ''
        )
      ),
      ''
    ),
    nullif(trim(v_name), ''),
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

revoke all on function private.handle_new_user() from public, anon, authenticated;

-- Backfill first_name for users who haven't completed onboarding yet
update public.profiles p
set first_name = coalesce(
  nullif(trim(u.raw_user_meta_data ->> 'given_name'), ''),
  nullif(
    trim(
      regexp_replace(
        regexp_replace(trim(p.display_name), '\s+\S+$', ''),
        '\s+[A-Za-z]\.?$',
        ''
      )
    ),
    ''
  ),
  p.first_name
)
from auth.users u
where u.id = p.id
  and p.onboarding_semester_id is null;
