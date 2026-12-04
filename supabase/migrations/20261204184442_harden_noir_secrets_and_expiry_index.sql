-- Defense-in-depth: server-only secret storage must not rely on grants alone.
ALTER TABLE private.noir_api_secrets ENABLE ROW LEVEL SECURITY;

-- Keep the canonical partial expiry index and remove the exact duplicate.
DROP INDEX IF EXISTS public.game_sessions_expiry_idx;
