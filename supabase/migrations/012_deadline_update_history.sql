-- Track full deadline update history with editor names and changed fields,
-- and expose update_history on public_deadlines.

alter table public.deadlines
  add column if not exists update_history jsonb not null default '[]'::jsonb;

create or replace function private.record_deadline_update_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_actor_name text;
  v_changed text[] := '{}';
  v_summary text;
  v_entry jsonb;
  v_existing jsonb;
begin
  -- Clients cannot overwrite or clear existing audit history
  v_existing := coalesce(old.update_history, '[]'::jsonb);
  new.update_history := v_existing;

  if new.title is distinct from old.title then
    v_changed := array_append(v_changed, 'title');
  end if;
  if new.course_id is distinct from old.course_id then
    v_changed := array_append(v_changed, 'subject');
  end if;
  if new.section_label is distinct from old.section_label then
    v_changed := array_append(v_changed, 'section');
  end if;
  if new.category is distinct from old.category then
    v_changed := array_append(v_changed, 'category');
  end if;
  if new.track is distinct from old.track then
    v_changed := array_append(v_changed, 'track');
  end if;
  if new.date_precision is distinct from old.date_precision
     or new.start_at is distinct from old.start_at
     or new.end_at is distinct from old.end_at
     or new.is_all_day is distinct from old.is_all_day
     or new.custom_date_text is distinct from old.custom_date_text then
    v_changed := array_append(v_changed, 'schedule');
  end if;
  if new.description is distinct from old.description then
    v_changed := array_append(v_changed, 'notes');
  end if;
  if new.reference_url is distinct from old.reference_url then
    v_changed := array_append(v_changed, 'link');
  end if;

  if coalesce(array_length(v_changed, 1), 0) = 0 then
    return new;
  end if;

  v_actor_id := auth.uid();
  if v_actor_id is null then
    v_actor_name := 'System';
  elsif new.is_anonymous and v_actor_id = new.created_by then
    v_actor_name := 'Anonymous';
  else
    select coalesce(nullif(trim(display_name), ''), 'Blockmate')
    into v_actor_name
    from public.profiles
    where id = v_actor_id;

    v_actor_name := coalesce(v_actor_name, 'Blockmate');
  end if;

  v_summary := 'Updated ' || array_to_string(v_changed, ', ');
  v_entry := jsonb_build_object(
    'updated_at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'updated_by_name', v_actor_name,
    'summary', v_summary
  );

  -- Prepend newest entry first, capping at 50 entries
  select coalesce(jsonb_agg(elem order by idx), '[]'::jsonb)
  into new.update_history
  from (
    select elem, idx
    from jsonb_array_elements(jsonb_build_array(v_entry) || v_existing)
      with ordinality as arr(elem, idx)
    where idx <= 50
  ) sub;

  return new;
end;
$$;

revoke all on function private.record_deadline_update_history() from public, anon, authenticated;

drop trigger if exists trg_deadlines_update_history on public.deadlines;
create trigger trg_deadlines_update_history
  before update on public.deadlines
  for each row execute function private.record_deadline_update_history();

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
  case
    when d.is_anonymous then null
    else p.avatar_url
  end as author_avatar_url,
  d.update_history
from public.deadlines d
left join public.profiles p on p.id = d.created_by
where d.status = 'approved';

grant select on public.public_deadlines to anon, authenticated;
