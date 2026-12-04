# Server-Authoritative Session Design

**Status:** Core implementation deployed; user-confirmed email login/logout/re-login and same-account case restoration. Full authenticated security verification remains open.  
**Release gate:** Required before public beta or production.

## Current request model

1. The player signs in through the Supabase passwordless email magic-link flow.
2. The browser sends the Supabase access token as a bearer token.
3. Express verifies the token with Supabase Auth and derives the owner from the verified user ID.
4. Session creation, retrieval, and updates use secret-gated Supabase RPC functions.
5. The browser sends a session ID, latest detective message, and optional evidence ID. The authenticated path does not accept client-supplied canonical case truth or authoritative progression.
6. The server validates evidence, resolves clue progression, calculates patience/suspicion, enforces the confession gate, and persists the next session version.
7. Responses redact hidden truth and seal unrevealed evidence.

## Storage and trust boundaries

- `game_sessions` and `game_saves` have RLS enabled and no direct client table policies.
- RPC functions run as SECURITY DEFINER with a fixed search path, authenticated-user checks, and an additional server-only secret.
- The server secret is stored in the private database schema and Render environment only.
- The browser stores access/refresh tokens and a local archive in local storage; this remains a security-review item.
- Session expiry is seven days. The API rejects expired sessions. The hourly physical-deletion cron job is deployed and has successful recorded runs; controlled deletion verification remains open.
- `game_saves` exists but has no dedicated save-slot API.

## Verified and unverified

User-confirmed: login, sign-out, re-login, and same-account case-state restoration on 1 December 2026.

Automated CI: unit/API tests, production build, public health/homepage smoke, and desktop/mobile rendering pass. The live smoke workflow skips authenticated ownership and TTS checks because it has no dedicated QA access token.

Still required: live forged-evidence rejection, hidden-truth redaction, cross-user isolation, session expiry, stale/concurrent turn conflict, replay protection, account recovery, export/deletion, and independent RPC/security review.

## Abuse and cost controls

Global and per-feature rate limits, request-size limits, Helmet headers, exact-origin CORS checks, bounded model output, and server-side provider credentials are implemented. Operational alerting, abuse monitoring, spend limits, incident response, and a recovery/deletion runbook remain release tasks.

Do not describe the system as tamper-proof or production-secure until the remaining live security tests and independent review pass.
