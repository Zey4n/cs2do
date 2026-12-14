-- Restore Zeyan's Admin accounts, permanently lock Admin roles against demotion,
-- and allow Moderators (block_rep) to add/remove User (student) allowlist entries.

update public.profiles
set role = 'admin'
where email in ('irabagonzeyan@gmail.com', 'zairabagon@up.edu.ph');

create or replace function private.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('cs2do.review_prestige_update', true) = '1'
     and new.role is not distinct from old.role
     and new.manual_trusted is not distinct from old.manual_trusted
     and new.email is not distinct from old.email then
    return new;
  end if;

  -- Admin accounts can never be demoted via app/API requests
  if auth.uid() is not null and old.role = 'admin' and new.role is distinct from 'admin' then
    raise exception 'Forbidden: Admin accounts are permanently locked and cannot be demoted.';
  end if;

  if auth.uid() is not null and not private.is_admin() then
    if new.role is distinct from old.role
       or new.prestige_score is distinct from old.prestige_score
       or new.manual_trusted is distinct from old.manual_trusted
       or new.email is distinct from old.email then
      raise exception 'Forbidden: only Admins can modify protected profile fields.';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.prevent_profile_privilege_escalation() from public, anon, authenticated;

-- Allowlist RLS: Moderators can manage User (student) entries; Admins manage Users + Moderators; Admin entries are locked
drop policy if exists "Admins insert allowlist" on public.block_allowlist;
drop policy if exists "Admins update allowlist" on public.block_allowlist;
drop policy if exists "Admins delete allowlist" on public.block_allowlist;
drop policy if exists "Admins and moderators insert allowlist" on public.block_allowlist;
drop policy if exists "Admins and moderators update allowlist" on public.block_allowlist;
drop policy if exists "Admins and moderators delete allowlist" on public.block_allowlist;

create policy "Admins and moderators insert allowlist"
  on public.block_allowlist for insert
  to authenticated
  with check (
    private.is_admin()
    or (private.is_moderator() and default_role = 'student')
  );

create policy "Admins and moderators update allowlist"
  on public.block_allowlist for update
  to authenticated
  using (
    private.is_admin()
    or (private.is_moderator() and default_role = 'student')
  )
  with check (
    private.is_admin()
    or (private.is_moderator() and default_role = 'student')
  );

create policy "Admins and moderators delete allowlist"
  on public.block_allowlist for delete
  to authenticated
  using (
    (private.is_admin() and default_role <> 'admin')
    or (private.is_moderator() and default_role = 'student')
  );
