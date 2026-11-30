# Server-Authoritative Session Design

**Status:** Initial authenticated session implementation committed; live security and gameplay verification still required.  
**Release gate:** Required before a paid or production launch.

## Why this is required

The previous API accepted client-supplied case definitions and progression. The authenticated session path now loads canonical state from Supabase, verifies the Supabase access token, derives the owner from `auth.uid()`, and accepts only a session ID, latest player message, and optional discovered evidence ID. Keep the legacy body path disabled in production by requiring the Render Supabase configuration.

## Target request model

1. The client requests a new session using a server-known case ID or a server-side case-generation operation.
2. The server validates the case and creates a cryptographically random session bearer token. Only a hash of the token is stored.
3. The server stores the canonical case snapshot and authoritative game state: case ID, session status, turn count, patience, suspicion, discovered evidence, presented evidence, transcript, and timestamps.
4. Each gameplay request contains the session token and the detective's latest message (plus an optional selected evidence ID). It does not submit a replacement case, state object, or full authoritative transcript.
5. The server loads the session, validates ownership/token, appends the user message, applies evidence rules, calls the narrative provider if configured, validates the model response, and commits the updated state.
6. The server—not the model or browser—decides whether a clue is unlocked, whether a confession is valid, and whether the session is won, lost, or still active.
7. The client receives only the state needed to render the current view. Hidden truth, unrevealed clues, provider credentials, and internal scoring rules remain server-side.

## Persistence and isolation

- Use a durable database table for sessions and a separate case snapshot / evidence representation. A session must survive ordinary process restarts.
- Store only a hash of each opaque session token; never log the raw token.
- If player accounts are added, bind every session to an authenticated player ID and enforce ownership on every read/write. An anonymous session token is not a substitute for account authentication.
- Use optimistic concurrency (a monotonically increasing session version) to reject stale or replayed writes.
- Expire abandoned anonymous sessions and define a retention/deletion policy before collecting player accounts or personal data.
- A single-process in-memory Map is not an acceptable production store: it loses sessions on restart and does not safely coordinate multiple instances.

## Abuse and cost controls

- Keep global and per-route rate limits; add provider-specific quotas and a hard monthly spend ceiling before enabling paid AI.
- Bound message length, transcript length, evidence count, model output size, and generation time.
- Apply stricter limits to case generation and TTS than to ordinary health checks.
- Do not expose provider errors, stack traces, prompts, or secrets to clients.
- Add request IDs and structured operational logs without recording sensitive gameplay text by default.

## Migration sequence

1. Move all playable case definitions, including the local starter case, into a server-owned case registry.
2. Add session creation, session retrieval, and session-bound interrogation endpoints.
3. Introduce durable storage and token hashing; configure backups and recovery.
4. Update the client to send only a session token and the latest player action.
5. Add tests for forged case IDs, forged evidence IDs, early confession, stale session versions, token reuse, cross-session access, expired sessions, process restart, and concurrent turns.
6. Keep the old request shape disabled or behind a temporary development-only flag, then remove it before public beta.
7. Complete manual gameplay and browser QA after the migration.

## Current implementation boundary

Implemented: Supabase anonymous authentication, server-side token verification, owner-scoped secret-gated RPC operations, direct table access revoked for client roles, server-owned session state, sealed unrecovered evidence in client responses, server-calculated patience/suspicion, server-side evidence validation, and server-side confession gating.

Still required: verify anonymous sign-in configuration, live integration and negative tests, concurrency/version conflict handling, turn replay protection, account upgrade/recovery, cloud-save API, independent security review, and full manual gameplay/browser QA. Do not describe the game as tamper-proof or production-secure until these checks pass.
