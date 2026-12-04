# BLACK LOTUS / NOIR — Project Handover

**Updated:** 5 December 2026  
**Repository:** https://github.com/tanvirsparklegifts/black-lotus-noir  
**Live service:** https://black-lotus-noir.onrender.com  
**Supabase project:** `jirkyzdomvilmblkqmvu` (`black-lotus-noir`, Singapore)

## Last user-confirmed checkpoint
On 1 December 2026, the user confirmed email login, sign-out, re-login, and restoration of the same case state after re-login. Do not repeat this flow unless a regression is observed.

## Current implementation
- React + Vite client and Express API.
- Server-side Gemini integration; no provider key is exposed to browser source.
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
- `noir-purge-expired-sessions` exists on hourly schedule `15 * * * *`; latest three recorded runs succeeded.
- `private.noir_api_secrets` now has RLS enabled.
- `anon` and `authenticated` have no schema USAGE or table SELECT privilege on the private secret table.
- Duplicate partial index `game_sessions_expiry_idx` was removed; canonical `game_sessions_expires_at_idx` remains.
- Current check found 10 sessions and 0 expired rows. A controlled expired-row deletion test remains pending.

## Latest live API check
`GET /api/health` returned `status=ok`, `aiConfigured=true`, `cloudSessionsConfigured=true`, `sessionApiVersion=2`.

## Remaining release gates
1. Complete current CI including Playwright desktop/mobile smoke.
2. Run authenticated live API checks: session create/resume, hidden-truth redaction, forged-evidence rejection, progression persistence, cross-user isolation, expiry, stale/concurrent turns, and replay resistance.
3. Run a controlled expired-row deletion test.
4. Test real Gemini TTS in signed-in browser sessions across representative languages and voice genders; measure latency and playback.
5. Complete all three case playtests, replay/failure paths, refresh/archive restore, and accessibility checks.
6. Review `public.noir_create_session`, `public.noir_get_session`, and `public.noir_update_session`: all three SECURITY DEFINER RPCs are currently executable by the `authenticated` role, which Supabase flags as a security warning. Confirm necessity; otherwise revoke client execution and retain server-only access.
7. Enable Supabase leaked-password protection.
8. Add account export/deletion, dedicated cloud-save slots, abuse monitoring/alerting, and independent security review.
9. Complete privacy/Terms legal review, operator identity/contact, consent/data-rights workflows, retention, cross-border processing, age eligibility, and Bangladesh counsel review.

**Release classification remains early-access prototype / NO-GO for public production launch.** Do not change status to beta or production until the corresponding gates pass.

## Next step
Wait for current BLACK LOTUS CI and inspect Playwright results. Then review the SECURITY DEFINER RPC grants and prepare a separate server-only access hardening change. Preserve the user-confirmed login checkpoint.
