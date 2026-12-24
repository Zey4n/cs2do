-- Emit explicit human-readable change details in deadlines.update_history
-- (e.g., "Updated schedule from 4:59 PM to 11:59 PM") while keeping all
-- creator attribution and anonymous edit privacy invariants intact.

create or replace function private.format_deadline_category_label(p_category text)
returns text
language sql
immutable
as $$
  select case p_category
    when 'exam' then 'Exam'
    when 'task' then 'Deadline'
    when 'activity' then 'Deadline'
    when 'academic' then 'UPM Calendar'
    when 'suspension' then 'UPM Calendar'
    when 'holiday' then 'Holiday'
    else coalesce(p_category, 'Deadline')
  end;
$$;

create or replace function private.format_deadline_track_label(p_track text)
returns text
language sql
immutable
as $$
  select case p_track
    when 'both' then 'Both Tracks'
    when 'hi' then 'Health Informatics'
    when 'statcomp' then 'Statistical Computing'
    else coalesce(p_track, 'Both Tracks')
  end;
$$;

create or replace function private.format_manila_time_only(p_ts timestamptz)
returns text
language sql
immutable
as $$
  select ltrim(to_char(p_ts at time zone 'Asia/Manila', 'HH12:MI AM'), '0');
$$;

create or replace function private.format_manila_short_date(p_ts timestamptz)
returns text
language sql
immutable
as $$
  select to_char(p_ts at time zone 'Asia/Manila', 'Mon')
    || ' '
    || extract(day from p_ts at time zone 'Asia/Manila')::int::text;
$$;

create or replace function private.format_deadline_schedule_label(
  p_precision text,
  p_start timestamptz,
  p_end timestamptz,
  p_all_day boolean,
  p_custom text
)
returns text
language plpgsql
immutable
as $$
declare
  v_custom text;
  v_start_key text;
  v_end_key text;
  v_start_date text;
  v_end_date text;
  v_start_time text;
  v_end_time text;
begin
  v_custom := nullif(trim(coalesce(p_custom, '')), '');
  if v_custom is not null then
    return v_custom;
  end if;

  if p_precision = 'tba' or p_start is null then
    return 'Date TBA';
  end if;

  v_start_date := private.format_manila_short_date(p_start);
  if p_precision = 'approximate' then
    return 'Around ' || v_start_date;
  end if;

  v_start_key := to_char(p_start at time zone 'Asia/Manila', 'YYYY-MM-DD');
  v_end_key := case
    when p_end is not null then to_char(p_end at time zone 'Asia/Manila', 'YYYY-MM-DD')
    else null
  end;

  if p_precision = 'range' and p_end is not null and v_end_key <> v_start_key then
    v_end_date := private.format_manila_short_date(p_end);
    return v_start_date || ' – ' || v_end_date;
  end if;

  if p_all_day then
    return v_start_date || ' (All day)';
  end if;

  v_start_time := private.format_manila_time_only(p_start);
  if p_end is not null then
    v_end_time := private.format_manila_time_only(p_end);
    if v_end_key = v_start_key then
      return v_start_date || ', ' || v_start_time || '–' || v_end_time;
    else
      v_end_date := private.format_manila_short_date(p_end);
      return v_start_date || ', ' || v_start_time || ' – ' || v_end_date || ', ' || v_end_time;
    end if;
  end if;

  return v_start_date || ', ' || v_start_time;
end;
$$;

create or replace function private.record_deadline_update_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_actor_name text;
  v_edit_anon boolean;
  v_changes text[] := '{}';
  v_summary text;
  v_entry jsonb;
  v_existing jsonb;

  v_old_custom text;
  v_new_custom text;
  v_old_start_key text;
  v_new_start_key text;
  v_old_end_key text;
  v_new_end_key text;
  v_old_same_day boolean;
  v_new_same_day boolean;
  v_old_sched_part text;
  v_new_sched_part text;

  v_old_course text;
  v_new_course text;
  v_old_sec text;
  v_new_sec text;
  v_old_desc text;
  v_new_desc text;
begin
  -- Always preserve original creator attribution and clear transient edit flag
  new.created_by := old.created_by;
  new.is_anonymous := old.is_anonymous;

  v_edit_anon := coalesce(new.last_edit_anonymous, false);
  new.last_edit_anonymous := false;

  v_existing := coalesce(old.update_history, '[]'::jsonb);
  new.update_history := v_existing;

  if new.title is distinct from old.title then
    v_changes := array_append(
      v_changes,
      'Updated title from "' || coalesce(old.title, '') || '" to "' || coalesce(new.title, '') || '"'
    );
  end if;

  if new.course_id is distinct from old.course_id then
    if old.course_id is null then
      v_old_course := 'UPM Calendar';
    else
      select coalesce(code, 'UPM Calendar') into v_old_course from public.courses where id = old.course_id;
      v_old_course := coalesce(v_old_course, 'UPM Calendar');
    end if;

    if new.course_id is null then
      v_new_course := 'UPM Calendar';
    else
      select coalesce(code, 'UPM Calendar') into v_new_course from public.courses where id = new.course_id;
      v_new_course := coalesce(v_new_course, 'UPM Calendar');
    end if;

    v_changes := array_append(
      v_changes,
      'Updated subject from ' || v_old_course || ' to ' || v_new_course
    );
  end if;

  if new.section_label is distinct from old.section_label then
    v_old_sec := nullif(trim(coalesce(old.section_label, '')), '');
    v_new_sec := nullif(trim(coalesce(new.section_label, '')), '');
    if v_old_sec is null and v_new_sec is not null then
      v_changes := array_append(v_changes, 'Set section to ' || v_new_sec);
    elsif v_old_sec is not null and v_new_sec is null then
      v_changes := array_append(v_changes, 'Cleared section (was ' || v_old_sec || ')');
    elsif v_old_sec is distinct from v_new_sec then
      v_changes := array_append(v_changes, 'Updated section from ' || v_old_sec || ' to ' || v_new_sec);
    end if;
  end if;

  if new.category is distinct from old.category then
    v_changes := array_append(
      v_changes,
      'Updated category from '
        || private.format_deadline_category_label(old.category::text)
        || ' to '
        || private.format_deadline_category_label(new.category::text)
    );
  end if;

  if new.track is distinct from old.track then
    v_changes := array_append(
      v_changes,
      'Updated track from '
        || private.format_deadline_track_label(old.track::text)
        || ' to '
        || private.format_deadline_track_label(new.track::text)
    );
  end if;

  if new.date_precision is distinct from old.date_precision
     or new.start_at is distinct from old.start_at
     or new.end_at is distinct from old.end_at
     or new.is_all_day is distinct from old.is_all_day
     or new.custom_date_text is distinct from old.custom_date_text then
    v_old_custom := nullif(trim(coalesce(old.custom_date_text, '')), '');
    v_new_custom := nullif(trim(coalesce(new.custom_date_text, '')), '');

    v_old_start_key := case when old.start_at is not null then to_char(old.start_at at time zone 'Asia/Manila', 'YYYY-MM-DD') else null end;
    v_new_start_key := case when new.start_at is not null then to_char(new.start_at at time zone 'Asia/Manila', 'YYYY-MM-DD') else null end;
    v_old_end_key := case when old.end_at is not null then to_char(old.end_at at time zone 'Asia/Manila', 'YYYY-MM-DD') else null end;
    v_new_end_key := case when new.end_at is not null then to_char(new.end_at at time zone 'Asia/Manila', 'YYYY-MM-DD') else null end;

    v_old_same_day := v_old_custom is null
      and old.date_precision not in ('tba', 'approximate')
      and old.start_at is not null
      and (old.end_at is null or v_old_end_key = v_old_start_key);

    v_new_same_day := v_new_custom is null
      and new.date_precision not in ('tba', 'approximate')
      and new.start_at is not null
      and (new.end_at is null or v_new_end_key = v_new_start_key);

    if v_old_same_day and v_new_same_day and v_old_start_key = v_new_start_key then
      v_old_sched_part := case
        when old.is_all_day then 'All day'
        when old.end_at is not null then private.format_manila_time_only(old.start_at) || '–' || private.format_manila_time_only(old.end_at)
        else private.format_manila_time_only(old.start_at)
      end;
      v_new_sched_part := case
        when new.is_all_day then 'All day'
        when new.end_at is not null then private.format_manila_time_only(new.start_at) || '–' || private.format_manila_time_only(new.end_at)
        else private.format_manila_time_only(new.start_at)
      end;
    else
      v_old_sched_part := private.format_deadline_schedule_label(
        old.date_precision::text, old.start_at, old.end_at, old.is_all_day, old.custom_date_text
      );
      v_new_sched_part := private.format_deadline_schedule_label(
        new.date_precision::text, new.start_at, new.end_at, new.is_all_day, new.custom_date_text
      );
    end if;

    v_changes := array_append(
      v_changes,
      'Updated schedule from ' || v_old_sched_part || ' to ' || v_new_sched_part
    );
  end if;

  if new.description is distinct from old.description then
    v_old_desc := nullif(trim(coalesce(old.description, '')), '');
    v_new_desc := nullif(trim(coalesce(new.description, '')), '');
    if v_old_desc is null and v_new_desc is not null then
      if char_length(v_new_desc) <= 60 then
        v_changes := array_append(v_changes, 'Added note: "' || v_new_desc || '"');
      else
        v_changes := array_append(v_changes, 'Added notes');
      end if;
    elsif v_old_desc is not null and v_new_desc is null then
      v_changes := array_append(v_changes, 'Removed notes');
    elsif v_old_desc is distinct from v_new_desc then
      v_changes := array_append(v_changes, 'Updated notes');
    end if;
  end if;

  if new.reference_url is distinct from old.reference_url then
    if nullif(trim(coalesce(old.reference_url, '')), '') is null
       and nullif(trim(coalesce(new.reference_url, '')), '') is not null then
      v_changes := array_append(v_changes, 'Added reference link');
    elsif nullif(trim(coalesce(old.reference_url, '')), '') is not null
          and nullif(trim(coalesce(new.reference_url, '')), '') is null then
      v_changes := array_append(v_changes, 'Removed reference link');
    else
      v_changes := array_append(v_changes, 'Updated reference link');
    end if;
  end if;

  if coalesce(array_length(v_changes, 1), 0) = 0 then
    return new;
  end if;

  v_actor_id := auth.uid();
  if v_actor_id is null then
    v_actor_name := 'System';
  elsif v_edit_anon then
    v_actor_name := 'Anonymous';
  else
    select coalesce(nullif(trim(display_name), ''), 'Blockmate')
    into v_actor_name
    from public.profiles
    where id = v_actor_id;

    v_actor_name := coalesce(v_actor_name, 'Blockmate');
  end if;

  v_summary := array_to_string(v_changes, E'\n');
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

revoke all on function private.format_deadline_category_label(text) from public, anon, authenticated;
revoke all on function private.format_deadline_track_label(text) from public, anon, authenticated;
revoke all on function private.format_manila_time_only(timestamptz) from public, anon, authenticated;
revoke all on function private.format_manila_short_date(timestamptz) from public, anon, authenticated;
revoke all on function private.format_deadline_schedule_label(text, timestamptz, timestamptz, boolean, text) from public, anon, authenticated;
revoke all on function private.record_deadline_update_history() from public, anon, authenticated;
