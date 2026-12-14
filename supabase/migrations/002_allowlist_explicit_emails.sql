-- Allow explicit admin-managed emails (such as personal admin accounts)
-- alongside @up.edu.ph blockmate emails in public.block_allowlist.

alter table public.block_allowlist
  drop constraint if exists block_allowlist_email_check;

alter table public.block_allowlist
  add constraint block_allowlist_email_check
  check (email = lower(email) and email like '%@%.%');

create or replace function public.is_email_allowlisted(p_email text)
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

create or replace function public.enforce_deadline_insert_rules()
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
  if v_email is null or not public.is_email_allowlisted(v_email) then
    raise exception 'Only allowlisted block members can submit deadlines.';
  end if;

  v_trusted := public.is_user_trusted(new.created_by);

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
