-- CS2DO Theme Preference Support
-- Stores each user's selected board theme slug (default: 'classic').

alter table public.profiles
  add column if not exists theme text not null default 'classic';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_theme_slug_check'
  ) then
    alter table public.profiles
      add constraint profiles_theme_slug_check
      check (theme ~ '^[a-z0-9_-]{1,32}$');
  end if;
end
$$;
