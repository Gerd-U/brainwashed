-- brainwashed: delete rooms (and their snapshots) older than 24 hours.
-- Uses pg_cron when the project has it (hourly job). Either way create_room also runs the
-- cleanup, so old rooms disappear even without pg_cron.

create or replace function public.delete_old_rooms()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted integer;
begin
  delete from rooms where updated_at < now() - interval '24 hours';
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

revoke all on function public.delete_old_rooms() from public, anon, authenticated;

create or replace function public.create_room(p_code text, p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  perform delete_old_rooms();
  insert into rooms (code, host_token) values (p_code, p_token);
  return true;
exception when unique_violation then
  return false;
end;
$$;

-- Hourly job with pg_cron, only if the extension is available in this project.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'brainwashed-delete-old-rooms';
    perform cron.schedule(
      'brainwashed-delete-old-rooms',
      '0 * * * *',
      'select public.delete_old_rooms()'
    );
  end if;
exception when others then
  raise notice 'pg_cron not available (%). Old rooms are deleted when a room is created.', sqlerrm;
end;
$$;
