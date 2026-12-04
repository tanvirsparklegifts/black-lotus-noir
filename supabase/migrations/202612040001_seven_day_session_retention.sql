-- BLACK LOTUS / NOIR: seven-day retention for investigation sessions.
-- Transcripts are stored inside game_sessions.state and are purged with the
-- session. game_saves are user-owned saves, not transcripts, and are retained.

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create index if not exists game_sessions_expires_at_idx
  on public.game_sessions (expires_at) where expires_at is not null;
create index if not exists game_sessions_created_at_idx
  on public.game_sessions (created_at) where expires_at is null;

create or replace function public.noir_create_session(
  p_api_secret text, p_case_id text, p_state jsonb, p_expires_at timestamptz
) returns jsonb
language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $$
declare created public.game_sessions;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from private.noir_api_secrets s
    where s.name = 'session_api' and s.secret = p_api_secret
  ) then
    raise exception 'invalid server credential' using errcode = '42501';
  end if;
  if p_expires_at is null or p_expires_at <= now()
     or p_expires_at > now() + interval '7 days' then
    raise exception 'session expiry must be within the next seven days'
      using errcode = '22023';
  end if;
  insert into public.game_sessions(owner_id, case_id, status, state, expires_at)
  values (auth.uid(), p_case_id, 'active', coalesce(p_state, '{}'::jsonb), p_expires_at)
  returning * into created;
  return to_jsonb(created);
end;
$$;

create or replace function public.noir_get_session(p_api_secret text, p_session_id uuid)
returns jsonb
language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $$
declare found public.game_sessions;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from private.noir_api_secrets s
    where s.name = 'session_api' and s.secret = p_api_secret
  ) then
    raise exception 'invalid server credential' using errcode = '42501';
  end if;
  select * into found
  from public.game_sessions
  where id = p_session_id
    and owner_id = auth.uid()
    and coalesce(expires_at, created_at + interval '7 days') > now();
  if found.id is null then return null; end if;
  return to_jsonb(found);
end;
$$;

create or replace function public.noir_update_session(
  p_api_secret text, p_session_id uuid, p_state jsonb, p_status text,
  p_expected_version bigint
) returns jsonb
language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $$
declare updated public.game_sessions;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from private.noir_api_secrets s
    where s.name = 'session_api' and s.secret = p_api_secret
  ) then
    raise exception 'invalid server credential' using errcode = '42501';
  end if;
  if p_status not in ('active','completed','abandoned','expired') then
    raise exception 'invalid session status';
  end if;
  update public.game_sessions
  set state = coalesce(p_state, '{}'::jsonb), status = p_status, updated_at = now()
  where id = p_session_id
    and owner_id = auth.uid()
    and coalesce(expires_at, created_at + interval '7 days') > now()
    and coalesce((state->>'version')::bigint, 0) = coalesce(p_expected_version, 0)
  returning * into updated;
  if updated.id is null then
    raise exception 'session expired, version conflict, or session not found'
      using errcode = '40001';
  end if;
  return to_jsonb(updated);
end;
$$;

-- The scheduled job runs as postgres. Client roles cannot invoke this function.
create or replace function private.noir_purge_expired_sessions()
returns bigint
language plpgsql security definer
set search_path = pg_catalog, public, private
as $$
declare deleted_count bigint;
begin
  delete from public.game_sessions
  where expires_at <= now()
     or (expires_at is null and created_at <= now() - interval '7 days');
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function private.noir_purge_expired_sessions() from public, anon, authenticated;

-- Replace the named hourly job idempotently.
select cron.unschedule(jobid)
from cron.job
where jobname = 'noir-purge-expired-sessions';

select cron.schedule(
  'noir-purge-expired-sessions',
  '15 * * * *',
  $job$select private.noir_purge_expired_sessions();$job$
);
