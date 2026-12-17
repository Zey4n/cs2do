-- Per-user completion state for tasks and exams (private to each student; never hides items from others).

create table if not exists public.user_deadline_completions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  deadline_id uuid not null references public.deadlines(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, deadline_id)
);

create index if not exists idx_user_deadline_completions_user
  on public.user_deadline_completions (user_id);

alter table public.user_deadline_completions enable row level security;

create policy "Users view own completions"
  on public.user_deadline_completions for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users insert own completions"
  on public.user_deadline_completions for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users delete own completions"
  on public.user_deadline_completions for delete
  to authenticated
  using (user_id = auth.uid());
