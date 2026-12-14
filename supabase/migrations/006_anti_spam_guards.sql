-- CS2DO Layer 3 Anti-Spam, Storage-Stuffing & Kill-Switch Guards
-- 1. Sliding-window per-user rate limit on deadline submissions (10 per 10 minutes for non-admins)
-- 2. Postgres text-length CHECK constraints to block storage stuffing
-- 3. Instant allowlist kill-switch on deadlines UPDATE and DELETE RLS policies

create index if not exists idx_deadlines_created_by_created_at
  on public.deadlines (created_by, created_at desc);

create or replace function private.enforce_deadline_insert_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_recent_count integer;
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

  -- Sliding-window rate limit for non-admins (protects against trusted-account console loops)
  if not private.is_admin() then
    select count(*) into v_recent_count
    from public.deadlines
    where created_by = new.created_by
      and created_at > now() - interval '10 minutes';

    if v_recent_count >= 10 then
      raise exception 'Rate limit exceeded: max 10 deadline submissions per 10 minutes.';
    end if;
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

revoke all on function private.enforce_deadline_insert_rules() from public, anon, authenticated;

-- Text-length bounds enforced at the Postgres engine level
alter table public.deadlines
  drop constraint if exists deadlines_text_length_check;

alter table public.deadlines
  add constraint deadlines_text_length_check
  check (
    char_length(title) between 1 and 140
    and char_length(coalesce(group_label, '')) <= 100
    and char_length(coalesce(section_label, '')) <= 40
    and char_length(coalesce(description, '')) <= 2000
    and char_length(coalesce(custom_date_text, '')) <= 120
    and char_length(coalesce(reference_url, '')) <= 500
    and char_length(coalesce(rejection_reason, '')) <= 500
  );

alter table public.courses
  drop constraint if exists courses_text_length_check;

alter table public.courses
  add constraint courses_text_length_check
  check (
    char_length(code) between 1 and 24
    and char_length(coalesce(nickname, '')) <= 24
    and char_length(title) between 1 and 120
  );

alter table public.profiles
  drop constraint if exists profiles_text_length_check;

alter table public.profiles
  add constraint profiles_text_length_check
  check (
    char_length(display_name) between 1 and 120
    and char_length(coalesce(first_name, '')) <= 60
  );

alter table public.user_courses
  drop constraint if exists user_courses_section_length_check;

alter table public.user_courses
  add constraint user_courses_section_length_check
  check (char_length(coalesce(section_label, '')) <= 40);

-- Instant allowlist kill-switch on deadlines UPDATE and DELETE
drop policy if exists "Authors edit own pending/trusted or moderators edit any" on public.deadlines;
create policy "Authors edit own pending/trusted or moderators edit any"
  on public.deadlines for update
  to authenticated
  using (
    private.is_moderator()
    or (
      created_by = (select auth.uid())
      and private.is_email_allowlisted(private.current_user_email())
      and (status = 'pending' or private.is_user_trusted((select auth.uid())))
    )
  )
  with check (
    private.is_moderator()
    or (
      created_by = (select auth.uid())
      and private.is_email_allowlisted(private.current_user_email())
      and (status = 'pending' or private.is_user_trusted((select auth.uid())))
    )
  );

drop policy if exists "Authors delete own pending/trusted or moderators delete any" on public.deadlines;
create policy "Authors delete own pending/trusted or moderators delete any"
  on public.deadlines for delete
  to authenticated
  using (
    private.is_moderator()
    or (
      created_by = (select auth.uid())
      and private.is_email_allowlisted(private.current_user_email())
      and (status = 'pending' or private.is_user_trusted((select auth.uid())))
    )
  );
