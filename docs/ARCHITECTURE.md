# BLACK LOTUS / NOIR — Current Architecture

**Status:** Live early-access prototype. This document distinguishes deployed implementation from remaining release gates.

## Runtime components

- **Web client:** React + Vite, responsive browser application.
- **API:** Node.js + Express on Render.
- **Authentication:** Supabase passwordless email magic link; the legacy anonymous endpoint is not the current UI flow.
- **Database:** Supabase PostgreSQL. `game_sessions` is used for authoritative sessions; `game_saves` exists but is not yet connected to a dedicated save-slot API.
- **Narrative AI:** Server-side Gemini text model with retry/failover and scripted fallback.
- **Speech:** Gemini 3.8 Flash TTS through the Interactions API; the model supports 132 TTS languages. Browser speech synthesis is a device-dependent fallback.
- **Quality:** Node test runner, GitHub Actions CI, live public smoke checks, and Playwright desktop/mobile rendering checks.

## Trust and gameplay flow

1. The player authenticates by email magic link.
2. The client sends a Supabase bearer token and a session action.
3. Express verifies the token and obtains the authenticated owner ID.
4. Supabase RPCs load and persist the server-owned session.
5. The server validates discovered evidence, resolves clue unlocks, calculates game progression, and enforces the confession gate.
6. Gemini generates suspect dialogue in the selected language when configured; deterministic rules remain authoritative.
7. The response sent to the client redacts hidden truth and unrevealed evidence.
8. TTS receives the verbatim dialogue text, selected character voice settings, and style metadata; Gemini detects the transcript language automatically.

## Language and voice scope

Gemini 3.8 Flash TTS supports 132 languages. NOIR exposes all 132 in the language selector plus Auto-detect. The selected locale is also sent as a language hint for the text model. Speech recognition and device-native speech availability depend on the browser and installed voices. The scripted offline dialogue fallback currently has Bengali and English coverage; it is not yet a full 132-language offline fallback.

## Security controls implemented

- Provider keys and session API secret remain server-side.
- Supabase access tokens are verified before authenticated session operations.
- Session ownership is derived from the verified user identity.
- Secret-gated SECURITY DEFINER RPCs mediate session reads/writes.
- RLS is enabled; no direct client table policies are present.
- Request size, global/per-route rate limits, security headers, and exact-origin CORS checks are applied.
- Hidden truth and unrevealed evidence are redacted from player responses.

## Remaining release gates

Live authenticated ownership/forged-evidence/cross-user/concurrency/replay tests; scheduled physical deletion of expired sessions; cloud-save slot API; account export/deletion and recovery; operational alerting; complete manual case playtests; accessibility/security review; approved privacy/terms and Bangladesh legal review; real multilingual TTS playback and voice-gender QA.
