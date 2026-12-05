# BLACK LOTUS / NOIR — Project Handover

**Updated:** 5 December 2026  
**Repository:** https://github.com/tanvirsparklegifts/black-lotus-noir  
**Live service:** https://black-lotus-noir.onrender.com  
**Supabase project:** `jirkyzdomvilmblkqmvu` (`black-lotus-noir`, Singapore)

## Last user-confirmed checkpoint
On 1 December 2026, the user confirmed email login, sign-out, re-login, and restoration of the same case state after re-login. Preserve this checkpoint; do not repeat the flow unless a regression is observed.

## Current implementation
- React + Vite client and Express API.
- Server-side Gemini integration; provider keys are not exposed to browser source.
- Gemini text retry/failover and scripted offline dialogue.
- Gemini 3.8 Flash TTS Interactions API; WAV normalization and audio extraction have unit coverage.
- 132-language TTS selector; offline dialogue fallback currently supports English and Bangla.
- Supabase email-authenticated sessions; server owns case truth, evidence progression, and confession gating.
- Seven-day session expiry plus hourly physical cleanup job.
- API request-size limits, Helmet headers, exact-origin CORS, and global/per-feature rate limits.

## Live Supabase verification — 5 December 2026
Project `jirkyzdomvilmblkqmvu` is `ACTIVE_HEALTHY`.

Applied migrations:
- `20261204071143 / 202612040001_seven_day_session_retention`
- `20261204184442 / harden_noir_secrets_and_expiry_index`

Verified:
- `noir-purge-expired-sessions` is active on hourly schedule `15 * * * *`; latest three recorded cron runs succeeded.
- A controlled synthetic expired-session test was inserted, purged by `private.noir_purge_expired_sessions()` (returned `deleted_rows=1`), and verified absent afterward.
- Post-test database check: 10 real sessions remain; 0 expired rows; 0 synthetic test rows remain.
- `private.noir_api_secrets` has RLS enabled. `anon` and `authenticated` have no schema USAGE or table SELECT privilege.
- `game_sessions` and `game_saves` have RLS enabled and no direct SELECT grants to `anon` or `authenticated`; `service_role` retains the expected server-side table access.
- Duplicate partial index `game_sessions_expiry_idx` was removed; canonical `game_sessions_expires_at_idx` remains.

## SECURITY DEFINER RPC review
The three RPCs `public.noir_create_session`, `public.noir_get_session`, and `public.noir_update_session` are SECURITY DEFINER and executable by `authenticated`. Supabase flags this pattern. **Do not revoke authenticated EXECUTE under the current architecture:** Express calls the RPCs with the signed-in user's bearer JWT and the server-held `NOIR_SESSION_API_SECRET`; each function independently requires non-null `auth.uid()`, validates the secret against the inaccessible `private.noir_api_secrets` table, and scopes reads/updates to `owner_id = auth.uid()`. Revoking this grant would break the verified server session path. `anon` EXECUTE is false. Keep the warning documented and preserve the dual-credential + owner-isolation checks. A future move to service-role-only RPC calls must first redesign the RPC owner binding and integration tests; do not simply swap keys or remove `auth.uid()`.

## Latest CI and live API
- GitHub Actions run [47401214392](https://github.com/tanvirsparklegifts/black-lotus-noir/actions/runs/47401214392) completed successfully: tests, frontend build, live deployment smoke test, Playwright desktop/mobile smoke, and screenshot artifact upload.
- Latest live `GET /api/health` returned `status=ok`, `aiConfigured=true`, `cloudSessionsConfigured=true`, `sessionApiVersion=2`.

## Authenticated QA harness — 5 December 2026\n- Added `scripts/authenticated-live-smoke.mjs` to exercise unauthenticated rejection, session creation, hidden-truth/evidence redaction, forged-evidence rejection, progression persistence, cross-user isolation, and Bangla WAV payload generation for both voice settings.\n- Added an opt-in GitHub Actions step; it runs only when `NOIR_QA_ACCESS_TOKEN_A` and `NOIR_QA_ACCESS_TOKEN_B` are configured as repository secrets. No credentials are committed.\n- Added `docs/AUTHENTICATED_QA.md` with secure setup and explicit test limitations.
- CI run [47501008624](https://github.com/tanvirsparklegifts/black-lotus-noir/actions/runs/47501008624) passed unit tests, frontend build, live smoke, and desktop/mobile Playwright smoke. The authenticated QA step completed via its skip path because dedicated QA tokens are not configured; this is **not** an authenticated test pass.\n- The authenticated suite has **not yet run** because dedicated QA access tokens are not configured. A CI skip is not a pass. WAV payload checks do not prove Android playback. Request replay/idempotency, expiry and concurrent-turn verification remain open.\n\n## Remaining release gates
1. Run authenticated live API tests: session create/resume, hidden-truth redaction, forged-evidence rejection, progression persistence, cross-user isolation, expiry, stale/concurrent turns, and replay resistance.
2. Test real Gemini TTS in signed-in browser sessions across representative languages and voice genders; measure latency and playback, especially Bangla on Android.
3. Complete all three case playtests, replay/failure paths, refresh/archive restore, and accessibility checks.
4. Enable Supabase leaked-password protection in Auth settings. Current Supabase project audit reports it disabled; the available connected Supabase controls do not expose the Auth-config update action. This is a dashboard/Management API configuration task, not a SQL migration.
5. Add account export/deletion, dedicated cloud-save slots, abuse monitoring/alerting, and independent security review.
6. Complete privacy/Terms legal review, operator identity/contact, consent/data-rights workflows, retention, cross-border processing, age eligibility, and Bangladesh counsel review.

**Release classification remains early-access prototype / NO-GO for public production launch.** Do not change status to beta or production until the corresponding gates pass.

## Next step
Prioritize authenticated live API security tests and real browser TTS playback. Preserve the user-confirmed login checkpoint and the current JWT + server-secret RPC contract.
