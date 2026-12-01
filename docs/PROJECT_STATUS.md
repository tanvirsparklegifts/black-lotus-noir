# BLACK LOTUS / NOIR — Project Handover

**Updated:** 1 December 2026  
**Repository:** https://github.com/tanvirsparklegifts/black-lotus-noir  
**Live service:** https://black-lotus-noir.onrender.com  
**Render service:** `srv-dc63qop5efls73adrr9g`  
**Supabase project:** `jirkyzdomvilmblkqmvu` (`black-lotus-noir`, Singapore)

## Last user-confirmed checkpoint

On 1 December 2026, the user confirmed:
- Email login worked.
- Sign out worked.
- Re-login worked.
- The same case state was restored after re-login.

Do not ask the user to repeat login/logout/re-login unless a new regression requires it. The user has not yet confirmed real Gemini TTS playback or male/female voice quality after the latest TTS changes.

## Implemented

- Server-authoritative Supabase sessions with owner-scoped secret-gated RPCs.
- Passwordless email magic-link UI; legacy anonymous endpoint remains but is not the current UI flow.
- Gemini text model configured on Render; CI health output reported `aiConfigured: true`.
- Gemini retry/failover and scripted offline dialogue.
- Gemini 3.8 Flash TTS moved to the official `/v1beta/interactions` request format; unary WAV output is preserved.
- Language selector contains 132 Gemini 3.8 Flash TTS languages plus Auto-detect.
- Selected language names are sent to the text and voice prompts.
- Browser-native fallback no longer chooses an unrelated-language voice when the selected locale has no installed device voice.
- If Gemini is unavailable, offline scripted dialogue is supported in English and Bangla only; explicitly selected other locales receive a clear 503 instead of silent English output.
- Tests added for the 132-language catalogue and non-English offline fallback guard.
- README, deployment, privacy, terms, security, storage, playtest and release documents refreshed.

## Verified evidence

- Previous CI run #207 passed tests, production build, public health/homepage smoke, and Playwright desktop/mobile checks.
- CI run #211 passed after the language prompt changes; its live smoke reported `aiConfigured: true`, health and homepage success, and email endpoint validation.
- CI live smoke explicitly skips authenticated session ownership and TTS because no dedicated QA access token is configured. Desktop/mobile viewport checks passed.
- Supabase audit: `game_sessions` has 7 rows (7 active, 0 expired, 0 completed); `game_saves` has 0 rows.
- RLS is enabled on both tables; no direct client policies exist. Table grants are limited to postgres/service_role.
- Three `noir_*` SECURITY DEFINER RPCs exist with fixed search_path; authenticated can execute, anon cannot.
- No `cron.job` relation exists; scheduled physical deletion is not configured.

## Current verification boundary

The latest TTS/language code changes have been pushed to `main`. Their final CI and Render deployment must be checked before calling this exact revision live. CI passing does not prove real TTS audio quality. No current browser/audio measurement has verified:
- Bengali, English, and representative non-Latin language playback.
- Male/female character voice distinction and role timbre.
- First-audio latency and response delay on Android.
- TTS failover and no-audio/error handling in a signed-in session.

## Remaining work

1. Confirm latest commit CI and Render deployment status.
2. Perform authenticated live API checks: session create/resume, hidden-truth redaction, forged-evidence rejection, progression persistence, cross-user isolation, expiry, stale/concurrent turns, and replay resistance.
3. Test real Gemini TTS in signed-in browser sessions across representative languages and both voice genders; measure response and playback latency.
4. Complete all three case playtests, replay/failure paths, refresh/archive restore, and manual accessibility checks.
5. Implement scheduled physical deletion of expired sessions; seven-day expiry currently blocks access but does not delete rows.
6. Implement account export/deletion and dedicated cloud-save slots; `game_saves` is currently unused.
7. Add operational abuse monitoring/alerting and independent security review of SECURITY DEFINER RPCs.
8. Complete privacy/Terms legal review, operator identity/contact, consent/data-rights workflows, retention, cross-border processing, age eligibility, and Bangladesh counsel review. Current release classification remains early access / NO-GO for public production launch.

## Next execution step

Poll GitHub Actions and Render for the latest `main` commit, verify the new deployment, then perform signed-in real TTS playback QA. Preserve the user-confirmed login checkpoint; do not repeat it without a regression.
