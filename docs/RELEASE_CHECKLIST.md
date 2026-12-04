# BLACK LOTUS / NOIR — Release Readiness Checklist

**Current release classification:** Early-access prototype.  
**Rule:** Do not mark the product production-ready until every launch-blocking item below has evidence attached.

## Verified in the current repository / deployment

- [x] GitHub Actions CI completed successfully for the latest code commit.
- [x] Frontend production build completed successfully.
- [x] Latest Render deployment reached `live`.
- [x] Render application logs show the Node server listening on the assigned port.
- [x] Server-side Gemini integration; no provider key is required for the scripted offline demo.
- [x] API request-size limit, global and per-feature rate limits (interrogation, case generation, TTS), Helmet security headers, and exact-origin CORS allowlist are present.
- [x] Evidence identifiers are normalized and client-supplied evidence references are filtered.
- [x] Two hand-authored fallback cases are available without a paid AI provider.
- [x] Automated API integration tests cover health, offline case rotation, scripted interrogation, invalid empty history, rejected CORS origins, malformed JSON, and no-key TTS behavior in CI.
- [x] Unit tests verify AI-generated evidence is normalized to three safe unique IDs and invalid inventories fall back to a known-good set.
- [x] The application displays a browser-local-save disclosure and links to the draft privacy notice and draft terms.

## Launch blockers — not yet verified or implemented

- [x] Live HTTP smoke confirmed homepage and health endpoints respond successfully.
- [x] User-confirmed browser flow: email login, sign-out, re-login, and same-account case-state restoration (1 Dec 2026).
- [ ] Pass authenticated live API tests for session create/resume, hidden-truth redaction, forged-evidence rejection, progression persistence, cross-user isolation, expiry, concurrency and TTS. Current CI smoke intentionally skips these because no dedicated QA access token is configured.
- [x] Add automated coverage ensuring same-origin production requests remain functional without weakening the explicit cross-origin allowlist.
- [ ] Run full gameplay QA for the local starter case and both fallback cases using [PLAYTEST_GUIDE.md](PLAYTEST_GUIDE.md): clue unlock, evidence presentation, confession gate, fail state, replay, and browser refresh.
- [x] Pass automated Chromium desktop/mobile rendering and horizontal-overflow checks in GitHub Actions; both 1440px desktop and 390px mobile passed.
- [x] CI validates API health, homepage, AI configuration, malformed email input, build and unit/integration tests.
- [ ] Add a dedicated authenticated QA token workflow; current CI cannot exercise live email-authenticated session ownership or TTS.
- [ ] Manually inspect the [browser screenshots artifact](https://github.com/tanvirsparklegifts/black-lotus-noir/actions/runs/46389559763) and record any visual defects.
- [ ] Verify keyboard navigation, visible focus, screen-reader labels, contrast, and reduced-motion behavior.
- [x] Document the server-authoritative session target architecture and migration/test sequence in [SESSION_SECURITY_DESIGN.md](SESSION_SECURITY_DESIGN.md).
- [x] Connect Express to Supabase Auth and secret-gated database RPCs; keep the server credential in Render secrets only.
- [x] Implement the authenticated session path: canonical server-owned case state, server-validated evidence IDs, server-calculated progression, and server-side confession gate.
- [x] Revoke direct `anon` / `authenticated` table grants and policies; hide unrevealed case details from client responses.
- [x] User-confirmed email login, sign-out, re-login, and same-account case restoration (1 Dec 2026).
- [ ] Verify authenticated session creation/resume, persistence, forged-evidence rejection, cross-user isolation, expired sessions, stale/concurrent turns, and replay resistance against the live deployment.
- [ ] Add abuse monitoring and operational alerting appropriate to the expected traffic.
- [ ] Complete dependency and security review; assess request validation, error disclosure, rate-limit bypass, and denial-of-service risks.
- [ ] Complete privacy, age eligibility, consumer terms, and jurisdiction review; publish approved notices and a monitored contact. Bangladesh Personal Data Protection Act, 2026 review and cross-border processing assessment are required.
- [x] Add in-product links to the draft privacy notice and draft terms, plus a clear browser-local-save disclosure.
- [x] Provision Supabase project and owner-scoped RLS tables for sessions and saves; harden ownership nullability and add lookup/expiry indexes. See [SUPABASE_STORAGE_READINESS.md](SUPABASE_STORAGE_READINESS.md).
- [ ] Complete legal review and publish approved privacy / terms notices with a monitored contact.
- [x] Add Gemini 3.8 Flash TTS Interactions API integration and 132-language selector.
- [ ] Test AI provider failure, quota exhaustion, invalid output, and real TTS playback in authenticated browser sessions across representative languages and male/female voice settings.
- [ ] Extend scripted offline dialogue fallback beyond English and Bangla.
- [x] Commit Supabase migration for hourly physical deletion of expired session rows (`202612040001_seven_day_session_retention.sql`).
- [x] Apply migration to live Supabase project; verify the `noir-purge-expired-sessions` hourly job exists and has successful recorded runs.
- [ ] Run a controlled expired-row deletion test. Cron execution is verified, but actual deletion of an expired test row has not yet been demonstrated.
- [x] Enable RLS on `private.noir_api_secrets` and remove duplicate `game_sessions_expiry_idx` through migration `20261204184442_harden_noir_secrets_and_expiry_index.sql`.
- [ ] Review the three `public.noir_*` SECURITY DEFINER RPCs still executable by `authenticated`.
- [ ] Enable Supabase leaked-password protection.
- [ ] Implement account export/deletion and cloud-save slot API; `game_saves` exists but currently has no rows or application endpoint.
- [ ] Confirm launch budget, provider limits, and free-tier cold-start behavior.

## Release gates

1. **Prototype:** CI and deployment work; manual QA may be incomplete.
2. **Public beta:** live smoke tests, core gameplay QA, mobile QA, approved notices, and abuse controls are complete; known limitations are disclosed.
3. **Production:** server-authoritative state, security review, operational monitoring, privacy/legal review, recovery plan, and release sign-off are complete.

Do not change the README status to beta or production until the corresponding gate has passed.
