-- BLACK LOTUS / NOIR: server-only session RPC boundary.
-- The server API secret is generated inside Postgres and must be copied to Render
-- as NOIR_SESSION_API_SECRET. Never commit the generated value.

create schema if not exists private;
create table if not exists private.noir_api_secrets (
  name text primary key,
  secret text not null
);
revoke all on schema private from public, anon, authenticated;
revoke all on table private.noir_api_secrets from public, anon, authenticated;
insert into private.noir_api_secrets(name, secret)
values ('session_api', encode(gen_random_bytes(48), 'hex'))
on conflict (name) do nothing;

do $$
declare p record;
begin
  for p in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public' and tablename in ('game_sessions', 'game_saves')
  loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

revoke all on table public.game_sessions, public.game_saves from anon, authenticated;

create or replace function public.noir_create_session(
  p_api_secret text, p_case_id text, p_state jsonb, p_expires_at timestamptz
) returns jsonb language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $$
declare created public.game_sessions;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if not exists (select 1 from private.noir_api_secrets s where s.name = 'session_api' and s.secret = p_api_secret) then
    raise exception 'invalid server credential' using errcode = '42501';
  end if;
  insert into public.game_sessions(owner_id, case_id, status, state, expires_at)
  values (auth.uid(), p_case_id, 'active', coalesce(p_state, '{}'::jsonb), p_expires_at)
  returning * into created;
  return to_jsonb(created);
end;
$$;

create or replace function public.noir_get_session(p_api_secret text, p_session_id uuid)
returns jsonb language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $$
declare found public.game_sessions;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if not exists (select 1 from private.noir_api_secrets s where s.name = 'session_api' and s.secret = p_api_secret) then
    raise exception 'invalid server credential' using errcode = '42501';
  end if;
  select * into found from public.game_sessions where id = p_session_id and owner_id = auth.uid();
  if found.id is null then return null; end if;
  return to_jsonb(found);
end;
$$;

create or replace function public.noir_update_session(
  p_api_secret text, p_session_id uuid, p_state jsonb, p_status text
) returns jsonb language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $$
declare updated public.game_sessions;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if not exists (select 1 from private.noir_api_secrets s where s.name = 'session_api' and s.secret = p_api_secret) then
    raise exception 'invalid server credential' using errcode = '42501';
  end if;
  if p_status not in ('active','completed','abandoned','expired') then raise exception 'invalid session status'; end if;
  update public.game_sessions
    set state = coalesce(p_state, '{}'::jsonb), status = p_status, updated_at = now()
    where id = p_session_id and owner_id = auth.uid()
    returning * into updated;
  if updated.id is null then return null; end if;
  return to_jsonb(updated);
end;
$$;

revoke all on function public.noir_create_session(text,text,jsonb,timestamptz) from public, anon;
revoke all on function public.noir_get_session(text,uuid) from public, anon;
revoke all on function public.noir_update_session(text,uuid,jsonb,text) from public, anon;
grant execute on function public.noir_create_session(text,text,jsonb,timestamptz) to authenticated;
grant execute on function public.noir_get_session(text,uuid) to authenticated;
grant execute on function public.noir_update_session(text,uuid,jsonb,text) to authenticated;
