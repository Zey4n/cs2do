-- Only register public.profiles when an allowlisted user actually signs in,
-- not automatically when their email is added to block_allowlist.

drop trigger if exists trg_sync_profile_on_allowlist_insert on public.block_allowlist;
drop function if exists private.sync_profile_for_allowlisted_email();

drop trigger if exists on_auth_user_signed_in on auth.users;
create trigger on_auth_user_signed_in
  after update of last_sign_in_at on auth.users
  for each row
  when (
    new.last_sign_in_at is not null
    and new.last_sign_in_at is distinct from old.last_sign_in_at
  )
  execute function private.handle_new_user();

delete from public.profiles p
using public.block_allowlist b, auth.users u
where lower(b.email) = lower(p.email)
  and u.id = p.id
  and p.role <> 'admin'
  and (u.last_sign_in_at is null or u.last_sign_in_at < b.created_at);
