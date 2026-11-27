-- brainwashed: room snapshots for the host page.
-- The table is closed to the anon key (RLS on, no policies). The browser only reaches it
-- through these functions, and only with the host token that created the room, so phones
-- can never read the card texts stored in a snapshot.

create table if not exists public.rooms (
  code text primary key check (code ~ '^[A-Z]{4}$'),
  host_token uuid not null,
  snapshot jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.rooms enable row level security;

-- Reserves a 4-letter code. Rooms untouched for a day are deleted so codes can be reused.
create or replace function public.create_room(p_code text, p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from rooms where updated_at < now() - interval '1 day';
  insert into rooms (code, host_token) values (p_code, p_token);
  return true;
exception when unique_violation then
  return false;
end;
$$;

create or replace function public.save_room(p_code text, p_token uuid, p_snapshot jsonb)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update rooms set snapshot = p_snapshot, updated_at = now()
  where code = p_code and host_token = p_token;
  return found;
end;
$$;

create or replace function public.load_room(p_code text, p_token uuid)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select snapshot from rooms where code = p_code and host_token = p_token;
$$;

revoke all on table public.rooms from anon, authenticated;
revoke all on function public.create_room(text, uuid) from public;
revoke all on function public.save_room(text, uuid, jsonb) from public;
revoke all on function public.load_room(text, uuid) from public;
grant execute on function public.create_room(text, uuid) to anon, authenticated;
grant execute on function public.save_room(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.load_room(text, uuid) to anon, authenticated;
