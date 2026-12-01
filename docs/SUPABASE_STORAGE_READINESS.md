# Supabase Storage Readiness — BLACK LOTUS / NOIR

**Audit date:** 1 December 2026  
**Supabase project:** `black-lotus-noir` (`jirkyzdomvilmblkqmvu`)  
**Region:** Singapore

## Verified infrastructure

- Supabase project is active and healthy.
- `public.game_sessions` and `public.game_saves` exist; RLS is enabled on both.
- No direct `anon` or `authenticated` table policies exist. Current table grants are limited to `postgres` and `service_role`.
- Session reads/writes use three `SECURITY DEFINER` RPCs: `noir_create_session`, `noir_get_session`, and `noir_update_session`. All have a fixed `search_path`; authenticated users can execute them, anonymous users cannot. The RPCs require the additional high-entropy server secret and authenticated `auth.uid()`.
- The server secret remains in the private schema and Render server environment; it is not stored in Git or client code.

## Live database snapshot

- `game_sessions`: 7 rows, all currently active; 0 expired and 0 completed at audit time.
- `game_saves`: 0 rows.
- No `pg_cron.job` relation exists in this project, so there is no verified scheduled expiry-deletion job.
- Seven-day expiry is enforced by the API, but expiry currently blocks access only; it does not physically delete expired rows.
- The separate `game_saves` table has no dedicated application API yet.

## Authentication and session integration

- The current UI uses passwordless Supabase email magic-link authentication. The legacy anonymous-auth endpoint remains in the server but is not the primary UI flow.
- The user confirmed successful login, sign-out, re-login, and restoration of the same case state on 1 December 2026.
- The browser stores access and refresh tokens in local storage for same-browser session restoration.
- Express verifies Supabase access tokens and derives the player identity from the verified token, not a client-supplied user ID.
- Session creation, retrieval, and updates use secret-gated RPCs. Canonical case data, hidden truth, evidence progression, and confession gating remain server-authoritative.
- The client receives sealed placeholders for undiscovered evidence and does not receive hidden truth.

## Remaining verification

- Live authenticated API tests for session creation, resume, turn persistence, forged evidence rejection, hidden-truth redaction, cross-user isolation, expiry, and concurrent/stale writes.
- Request replay protection and independent review of the authenticated SECURITY DEFINER RPC pattern.
- Scheduled physical deletion of expired sessions, plus user-requested export/deletion.
- Implement the cloud-save slot API or remove the unused `game_saves` table from the promised feature scope.
- Account recovery and cross-device restoration tests.
- Keep the product classified as an early-access prototype until these checks pass.

Never put a service-role key or `NOIR_SESSION_API_SECRET` in Vite variables, browser code, Git, or documentation.
