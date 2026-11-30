# Supabase Storage Readiness — BLACK LOTUS / NOIR

**Date:** 30 November 2026  
**Supabase project:** `black-lotus-noir` (`jirkyzdomvilmblkqmvu`)  
**Region:** `ap-southeast-1` (Singapore)

## Verified infrastructure

- Supabase project exists and reports `ACTIVE_HEALTHY`.
- `public.game_sessions` and `public.game_saves` exist; RLS is enabled on both.
- Both tables have owner-scoped SELECT, INSERT, UPDATE, and DELETE policies for the `authenticated` role. UPDATE policies include both `USING` and `WITH CHECK` owner predicates.
- Security advisor returned no findings at the time of this check.
- No rows existed in either table at the time of hardening.

## Database hardening applied

- `game_sessions.owner_id` is now NOT NULL and references `auth.users(id)`.
- Added an owner/update-time index and a partial expiry index for sessions.
- Added a unique `(user_id, slot_key)` index and a user/update-time index for saves.
- SQL is recorded in [the migration file](../supabase/migrations/202611300001_harden_game_session_storage.sql).

## Critical integration status

**This is database preparation, not a completed game-session integration.** The deployed Express API still accepts client-supplied case data and game state. The React client still saves progress in browser local storage. The API does not yet authenticate a Supabase user, create a server-owned session, or read/write these tables.

The public publishable key is not sufficient for a trusted server-side integration by itself. The Render service needs a server-side Supabase credential (preferably a dedicated restricted database role or service-role key kept only in Render secrets) and the application needs verified user authentication. Never put a service-role/secret key in Vite variables, browser code, Git, or this document.

## Required implementation sequence

1. Add Supabase Auth to the client and require a verified user identity for cloud sessions.
2. Verify access tokens on the Express server; never trust a user ID supplied in JSON.
3. Move case definitions and all progression state to server-owned storage.
4. Replace client-authoritative interrogation inputs with session-token + player-action requests.
5. Validate clue discovery, evidence presentation, confession eligibility, turn sequencing, and session ownership server-side.
6. Add tests for forged evidence, early confession, cross-user access, expired sessions, stale turns, restart persistence, and concurrent requests.
7. Only then enable cloud saves and remove the browser-only disclosure.

Until those steps pass, retain the early-access prototype classification and do not claim tamper-proof gameplay or cloud saves.
