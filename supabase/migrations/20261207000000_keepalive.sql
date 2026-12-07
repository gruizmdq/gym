-- The free plan pauses a project that gets no "user database activity" for a week. The weekly
-- `select now()` touched no table and didn't count: the project paused anyway (2026-12-07).
-- Now the heartbeat writes a row, and the cron calls it every day.

-- A single row with the time of the last beat. No one reads or writes it but heartbeat().
create table public.keepalive (
  id smallint primary key default 1 check (id = 1),
  beat_at timestamptz not null
);
alter table public.keepalive enable row level security;
revoke all on public.keepalive from anon, authenticated;

-- Security definer so the publishable key can call it without any grant on the table; all it
-- can do is move that timestamp. Same signature as before: the anon grant stays.
create or replace function public.heartbeat() returns timestamptz
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.keepalive (id, beat_at) values (1, now())
  on conflict (id) do update set beat_at = excluded.beat_at
  returning beat_at
$$;
