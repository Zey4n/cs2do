-- CS2DO Board Layout Preference Support
-- Stores whether a user sees the full board ('default') or only the filters and
-- lists ('compact').
--
-- Nullable on purpose: members removed before this migration were saved without
-- this column, and restoring them (019) inserts null for it. The app reads null
-- as 'default'.

alter table public.profiles
  add column if not exists board_layout text default 'default';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_board_layout_check'
  ) then
    alter table public.profiles
      add constraint profiles_board_layout_check
      check (board_layout in ('default', 'compact'));
  end if;
end
$$;
