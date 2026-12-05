# BLACK LOTUS / NOIR — Release Readiness Checklist

**Current release classification:** Early-access prototype.  
**Rule:** Do not mark the product production-ready until every launch-blocking item below has evidence attached.

## Verified in the current repository / deployment

- [x] Latest GitHub Actions CI completed successfully, including unit/integration tests, frontend build, live deployment smoke, and Playwright desktop/mobile smoke.
- [x] Frontend production build completed successfully.
- [x] Latest live API health check returned `status=ok`, `aiConfigured=true`, `cloudSessionsConfigured=true`, `sessionApiVersion=2`.
- [x] Server-side Gemini integration; provider keys are not exposed to browser source.
- [x] API request-size limit, global and per-feature rate limits, Helmet security headers, and exact-origin CORS allowlist are present.
- [x] Evidence identifiers are normalized and client-supplied evidence references are filtered.
- [x] Automated tests cover health, offline case rotation, scripted interrogation, invalid empty history, rejected CORS origins, malformed JSON, and no-key TTS behavior.
- [x] User-confirmed browser flow: email login, sign-out, re-login, and same-account case-state restoration (1 Dec 2026).
- [x] Chromium desktop/mobile rendering and horizontal-overflow checks passed at 1440px desktop and 390px mobile.
- [x] Server-authoritative session path is implemented: canonical server-owned case state, server-validated evidence IDs, server-calculated progression, and server-side confession gate.
- [x] Direct `anon` / `authenticated` table grants are revoked; unrevealed case details are hidden from client responses.
- [x] Supabase session/save tables use RLS with no direct SELECT grants for `anon` or `authenticated`.
- [x] RLS enabled on `private.noir_api_secrets`; `anon` and `authenticated` lack private schema USAGE and table SELECT privileges.
- [x] Duplicate `game_sessions_expiry_idx` removed; canonical expiry index retained.
- [x] Hourly `noir-purge-expired-sessions` job is active and has successful recorded runs.
- [x] Controlled cleanup test passed: one synthetic expired row was deleted by the cleanup function; subsequent query confirmed the test row and all expired rows were absent, with 10 real sessions remaining.
- [x] Three SECURITY DEFINER session RPCs reviewed. Their `authenticated` EXECUTE grant is intentional in the current design: Express forwards the signed-in user's JWT and a server-held secret; each RPC requires `auth.uid()`, validates the secret, and enforces owner_id scoping. `anon` EXECUTE is denied. Do not revoke the authenticated grant without first migrating the application to a separately tested server-only owner-binding design.
- [x] Gemini 3.8 Flash TTS integration and 132-language selector are implemented; audio conversion/extraction has unit coverage.
- [x] Draft privacy notice and terms links plus browser-local-save disclosure are present.

## Launch blockers — not yet verified or implemented

- [ ] Pass authenticated live API tests for session create/resume, hidden-truth redaction, forged-evidence rejection, progression persistence, and cross-user isolation. An opt-in runner is now present; CI skips it until two dedicated QA access-token secrets are configured.
- [ ] Verify expiry and stale/concurrent turn handling, and implement/test request replay or idempotency protection. These are not covered by the current runner.
- [x] Add an opt-in authenticated live QA runner and CI step. It requires two dedicated QA access-token secrets and never stores credentials in the repository.
- [ ] Configure the two dedicated QA token secrets and obtain a successful authenticated live run. See [AUTHENTICATED_QA.md](AUTHENTICATED_QA.md). Latest CI run 47501008624 passed other checks, but the authenticated step used its skip path because the tokens are not configured.
- [ ] Run full gameplay QA for the starter case and both fallback cases using [PLAYTEST_GUIDE.md](PLAYTEST_GUIDE.md): clue unlock, evidence presentation, confession gate, fail state, replay, and browser refresh.
- [x] Add automated checks that Bangla TTS returns a valid WAV container for both configured voice choices (execution requires the authenticated QA secrets).
- [ ] Test real TTS playback in authenticated browser sessions across representative languages and male/female voice settings; specifically verify Bangla on Android and record latency.
- [ ] Test AI provider failure, quota exhaustion, invalid output, and fallback behavior.
- [ ] Extend scripted offline dialogue fallback beyond English and Bangla.
- [ ] Verify keyboard navigation, visible focus, screen-reader labels, contrast, and reduced-motion behavior.
- [ ] Add abuse monitoring and operational alerting appropriate to expected traffic.
- [ ] Complete dependency and security review; assess request validation, error disclosure, rate-limit bypass, and denial-of-service risks.
- [ ] Enable Supabase leaked-password protection in Authentication settings. Current project audit reports it disabled; this must be changed through Supabase Auth configuration (Dashboard or Management API), not SQL.
- [ ] Implement account export/deletion and cloud-save slot API; `game_saves` exists but currently has no rows or application endpoint.
- [ ] Complete privacy, age eligibility, consumer terms, jurisdiction and cross-border processing review; publish approved notices and a monitored contact. Obtain Bangladesh legal review.
- [ ] Confirm launch budget, provider limits, and free-tier cold-start behavior.
- [ ] Complete independent security review and incident/recovery plan.

## Release gates

1. **Prototype:** CI and deployment work; manual QA may be incomplete.
2. **Public beta:** live smoke tests, core gameplay QA, mobile QA, approved notices, and abuse controls are complete; known limitations are disclosed.
3. **Production:** server-authoritative state, security review, operational monitoring, privacy/legal review, recovery plan, and release sign-off are complete.

Do not change the README status to beta or production until the corresponding gate has passed.
