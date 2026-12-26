-- The Great Christmas Game Show: run this once in Supabase > SQL Editor.

create table if not exists public.rooms (
  code        text primary key check (code ~ '^[A-Z]{4}$'),
  host_id     uuid not null default auth.uid(),
  state       jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  room_code   text not null references public.rooms(code) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 24),
  user_id     uuid,
  created_at  timestamptz not null default now()
);

-- One name per room (case-insensitive), and one phone registration per person per room.
create unique index if not exists players_room_name_key on public.players (room_code, lower(btrim(name)));
create unique index if not exists players_room_user_key on public.players (room_code, user_id) where user_id is not null;
create index if not exists rooms_host_idx on public.rooms (host_id, created_at desc);

alter table public.rooms   enable row level security;
alter table public.players enable row level security;

-- Helper: is the current user the host of this room?
create or replace function public.is_room_host(p_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rooms r where r.code = p_code and r.host_id = auth.uid());
$$;

create or replace function public.room_is_open(p_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.rooms r
    where r.code = p_code and coalesce((r.state->>'lobbyLocked')::boolean, false) = false
  );
$$;

-- Rooms: anyone can read (the TV and phones need it); only the host can change them.
drop policy if exists "rooms are readable" on public.rooms;
create policy "rooms are readable" on public.rooms for select using (true);

drop policy if exists "hosts create rooms" on public.rooms;
create policy "hosts create rooms" on public.rooms for insert to authenticated
  with check (host_id = auth.uid());

drop policy if exists "hosts update rooms" on public.rooms;
create policy "hosts update rooms" on public.rooms for update to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid());

drop policy if exists "hosts delete rooms" on public.rooms;
create policy "hosts delete rooms" on public.rooms for delete to authenticated
  using (host_id = auth.uid());

-- Players: anyone can read; contestants can register themselves while the lobby is open;
-- the host can add, rename and remove anyone in their room.
drop policy if exists "players are readable" on public.players;
create policy "players are readable" on public.players for select using (true);

drop policy if exists "join or host adds" on public.players;
create policy "join or host adds" on public.players for insert to authenticated
  with check (
    (user_id = auth.uid() and public.room_is_open(room_code))
    or (user_id is null and public.is_room_host(room_code))
  );

drop policy if exists "self or host edits" on public.players;
create policy "self or host edits" on public.players for update to authenticated
  using (user_id = auth.uid() or public.is_room_host(room_code))
  with check (user_id = auth.uid() or public.is_room_host(room_code));

drop policy if exists "self or host removes" on public.players;
create policy "self or host removes" on public.players for delete to authenticated
  using (user_id = auth.uid() or public.is_room_host(room_code));

-- Table privileges. Newer Supabase projects don't grant these automatically; RLS above still decides which rows.
grant usage on schema public to anon, authenticated;
grant select on public.rooms, public.players to anon, authenticated;
grant insert, update, delete on public.rooms, public.players to authenticated;
grant execute on function public.is_room_host(text), public.room_is_open(text) to anon, authenticated;

-- Realtime
alter table public.players replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.rooms;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.players;
exception when duplicate_object then null; end $$;
