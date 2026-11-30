-- Reject stale concurrent turns instead of allowing lost updates.
drop function if exists public.noir_update_session(text, uuid, jsonb, text);

create function public.noir_update_session(
  p_api_secret text,
  p_session_id uuid,
  p_state jsonb,
  p_status text,
  p_expected_version bigint
) returns jsonb
language plpgsql
security definer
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
    where id = p_session_id
      and owner_id = auth.uid()
      and coalesce((state->>'version')::bigint, 0) = coalesce(p_expected_version, 0)
    returning * into updated;
  if updated.id is null then raise exception 'session version conflict or session not found' using errcode = '40001'; end if;
  return to_jsonb(updated);
end;
$$;

revoke all on function public.noir_update_session(text,uuid,jsonb,text,bigint) from public, anon;
grant execute on function public.noir_update_session(text,uuid,jsonb,text,bigint) to authenticated;
