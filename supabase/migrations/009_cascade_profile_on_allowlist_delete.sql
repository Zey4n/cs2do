-- Cascade deletion from block_allowlist to public.profiles (never deleting Admins),
-- audit removals, and tighten DELETE RLS on block_allowlist.

create or replace function private.delete_profile_on_allowlist_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted_id uuid;
begin
  if old.default_role = 'admin' then
    return old;
  end if;

  delete from public.profiles
  where lower(email) = lower(old.email)
    and role <> 'admin'
  returning id into v_deleted_id;

  if auth.uid() is not null then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
    values (
      auth.uid(),
      'remove_allowlist_member',
      'block_allowlist',
      old.email,
      jsonb_build_object(
        'email', old.email,
        'profile_removed', v_deleted_id is not null
      )
    );
  end if;

  return old;
end;
$$;

drop trigger if exists trg_delete_profile_on_allowlist_delete on public.block_allowlist;
create trigger trg_delete_profile_on_allowlist_delete
  after delete on public.block_allowlist
  for each row execute function private.delete_profile_on_allowlist_delete();

revoke all on function private.delete_profile_on_allowlist_delete() from public, anon, authenticated;

drop policy if exists "Admins and moderators delete allowlist" on public.block_allowlist;
create policy "Admins and moderators delete allowlist"
  on public.block_allowlist for delete
  to authenticated
  using (
    lower(block_allowlist.email) <> private.current_user_email()
    and (
      (
        private.is_admin()
        and default_role <> 'admin'
        and not exists (
          select 1
          from public.profiles p
          where lower(p.email) = lower(block_allowlist.email)
            and p.role = 'admin'
        )
      )
      or (
        private.is_moderator()
        and default_role = 'student'
        and not exists (
          select 1
          from public.profiles p
          where lower(p.email) = lower(block_allowlist.email)
            and p.role in ('admin', 'block_rep')
        )
      )
    )
  );
