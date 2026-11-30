# Supabase Storage Readiness — BLACK LOTUS / NOIR

**Date:** 30 November 2026  
**Supabase project:** `black-lotus-noir` (`jirkyzdomvilmblkqmvu`)  
**Region:** `ap-southeast-1` (Singapore)

## Verified infrastructure

- Supabase project exists and reports `ACTIVE_HEALTHY`.
- `public.game_sessions` and `public.game_saves` exist; RLS is enabled on both.
- RLS is enabled on both tables. Direct table grants and all direct table policies for `anon` / `authenticated` have been removed; the application cannot read or mutate session JSON through the public table REST endpoints.
- Session reads/writes now pass through three `SECURITY DEFINER` RPC functions gated by a 384-bit server secret, plus the caller's authenticated `auth.uid()`. The secret is stored in a non-exposed `private` schema and only in the Render server environment.
- Supabase Security Advisor reports informational no-policy findings for the locked tables and warnings that authenticated users can invoke the secret-gated RPC functions. The functions reject calls without the server secret; this design still requires an independent review.
- No rows existed in either table at the time of hardening.

## Database hardening applied

- `game_sessions.owner_id` is now NOT NULL and references `auth.users(id)`.
- Added an owner/update-time index and a partial expiry index for sessions.
- Added a unique `(user_id, slot_key)` index and a user/update-time index for saves.
- SQL is recorded in [the migration file](../supabase/migrations/202611300001_harden_game_session_storage.sql).

## Integration status — implementation pushed; live verification pending

- Express now creates anonymous Supabase Auth identities, verifies each access token server-side, and derives ownership from `auth.uid()` rather than a client-supplied user ID.
- Session creation, retrieval, and updates use secret-gated RPC functions. The secret is generated in Postgres, stored in the non-exposed `private` schema, and configured as a Render secret; it is not committed to Git.
- The client sends a session ID, the latest detective message, and at most one selected evidence ID. It no longer sends the canonical case, hidden truth, patience, suspicion, or full evidence inventory in the authenticated session path.
- Session updates use an expected-version check in the database RPC to reject stale concurrent writes.
- Canonical case data and hidden truth remain in the server-side session JSON. Responses to the player redact hidden truth and replace undiscovered exhibits with sealed placeholders.
- Server code derives the player from the verified bearer token, rejects evidence not yet discovered in that session, calculates progression, enforces the confession gate, and persists each turn.
- The legacy client-authoritative path remains available only when Supabase server configuration is absent (for local demo/test mode); the live Render service is configured to use the authenticated path.

**Blocking configuration discovered by live CI:** Supabase Auth currently returns `422 anonymous_provider_disabled`. Anonymous Sign-Ins are disabled for this project. The connector available in this workspace cannot change Auth provider toggles. Enable it in Supabase Dashboard → Authentication → Providers → Anonymous Sign-Ins, then rerun the live smoke workflow. Until this is enabled, the secure API intentionally rejects gameplay requests rather than falling back to client-authoritative state.

After enabling: live create/resume/turn/forged-evidence/cross-user tests, Gemini/TTS provider checks, and desktop/mobile browser checks must pass. Turn versioning is enforced with an optimistic concurrency check; live stale-write tests and full request replay protection still need verification. Cloud save currently persists game sessions; the separate `game_saves` table is not yet used by a dedicated save API.

Never put a service-role/secret key in Vite variables, browser code, Git, or this document. The publishable key is not a secret; `NOIR_SESSION_API_SECRET` is server-only. The current app stores anonymous access and refresh tokens in browser local storage to resume a session on that browser; this remains a security-review item.

Until live tests and manual QA pass, retain the early-access prototype classification.
