-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- One row per backup; the app keeps your 10 most recent. Row-level security
-- means a logged-in user can only ever see their own rows.
create table if not exists public.backups (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  data jsonb not null
);
alter table public.backups enable row level security;
create policy "own select" on public.backups for select using (auth.uid() = user_id);
create policy "own insert" on public.backups for insert with check (auth.uid() = user_id);
create policy "own delete" on public.backups for delete using (auth.uid() = user_id);
