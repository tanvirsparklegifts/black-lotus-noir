-- Applied to Supabase project jirkyzdomvilmblkqmvu on 2026-11-30.
-- Ownership is mandatory; indexes support per-player session lookup and expiry cleanup.
alter table public.game_sessions alter column owner_id set not null;
create index if not exists game_sessions_owner_updated_idx on public.game_sessions (owner_id, updated_at desc);
create index if not exists game_sessions_expiry_idx on public.game_sessions (expires_at) where expires_at is not null;
create unique index if not exists game_saves_user_slot_unique on public.game_saves (user_id, slot_key);
create index if not exists game_saves_user_updated_idx on public.game_saves (user_id, updated_at desc);
