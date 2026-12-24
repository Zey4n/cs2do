-- Track when each user last viewed the top-bar notification feed
-- so unread counts stay synced across devices.

alter table public.profiles
  add column if not exists notifications_seen_at timestamptz;
