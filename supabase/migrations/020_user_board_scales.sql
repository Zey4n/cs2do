-- CS2DO Board Scale Preferences Support
-- Stores each user's preferred To Do List and Calendar S/M/L density ('sm', 'md', 'lg').

alter table public.profiles
  add column if not exists list_scale text not null default 'md',
  add column if not exists calendar_scale text not null default 'md';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_list_scale_check'
  ) then
    alter table public.profiles
      add constraint profiles_list_scale_check
      check (list_scale in ('sm', 'md', 'lg'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_calendar_scale_check'
  ) then
    alter table public.profiles
      add constraint profiles_calendar_scale_check
      check (calendar_scale in ('sm', 'md', 'lg'));
  end if;
end
$$;
