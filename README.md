# BLACK LOTUS — NOIR

<p align="center">
  <img src="https://tanvirsparklegifts.github.io/assets/black-lotus-logo.svg" alt="BLACK LOTUS logo" width="150">
</p>

<p align="center">
  <a href="https://tanvirsparklegifts.github.io/">EliteAxis Global portfolio</a> · <a href="https://github.com/tanvirsparklegifts">GitHub profile</a>
</p>

**An AI-powered interactive noir mystery experience.**

<details>
<summary>Quick links</summary>

- **Live Demo:** https://black-lotus-noir.onrender.com
- **Source Repository:** https://github.com/tanvirsparklegifts/black-lotus-noir
- **Deployment:** Hosted on Render; the live demo may take a short time to wake on the free tier.

</details>

BLACK LOTUS is an independent product initiative under EliteAxis Global. NOIR focuses on investigative storytelling, evidence analysis, character dialogue, and player decisions.

> **Status:** Live early-access prototype. The user confirmed email login, sign-out, re-login, and restoration of the same case state on 1 December 2026. Latest CI verifies API health, AI configuration, homepage, tests, build, and desktop/mobile rendering. Full authenticated ownership, cross-user isolation, concurrent-turn, and real multilingual TTS playback remain release gates.

## Included in this foundation

- React + Vite web application with responsive noir interface.
- Express API for interrogation, case generation, and text-to-speech.
- Optional Gemini API credentials kept on the server, never in browser source; device-native speech is the no-key audio fallback.
- Two rotating, hand-authored demo cases when no Gemini key is configured; the core loop does not require a paid AI key.
- Bounded AI response fields, a global API rate limit, and stricter per-feature limits for interrogation, case generation, and TTS.
- Normalized evidence inventories, unique safe IDs for AI-generated exhibits, and filtered client evidence references.
- Automated baseline tests and GitHub Actions build workflow.
- Proprietary source notice, trademark usage policy, and security guidance.

## Project boundaries

This repository is dedicated to BLACK LOTUS / NOIR. It is separate from AETHERON, Aetherium Vault, and other EliteAxis Global projects. Shared infrastructure may be integrated later through documented interfaces; source code and release histories remain separate.

## Architecture

| Layer | Implementation |
|---|---|
| Web client | React, Vite, responsive CSS |
| API service | Node.js, Express |
| Narrative adapter | Server-side Gemini API integration |
| Audio | Gemini 3.8 Flash TTS through the Interactions API (132 supported TTS languages); browser-native speech fallback is device-dependent |
| Game state | Supabase-backed email-authenticated sessions; server owns case truth, evidence progression and confession gating; local archive remains browser-side |
| Quality | Node test runner and GitHub Actions CI |

## Local development

Requirements: Node.js 20 or newer.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Add `GEMINI_API_KEY` to the server-side `.env` file if Gemini features are required.
4. Start both services: `npm run dev`
5. Open the Vite local URL shown in the terminal.

Without a Gemini key, the app supplies deterministic demo cases and scripted interrogation fallback in English and Bangla. Other selected languages require the server-side Gemini key for AI dialogue; Gemini 3.8 Flash TTS supports 132 languages. The browser/device speech fallback is limited by installed voices and browser support.

## Security baseline

- Never expose provider API keys in browser code.
- Keep secrets in server-side environment variables.
- Commit placeholders only; never commit real credentials.
- Validate model output before using it in game state.
- Treat model-generated text as untrusted input.
- Configure `CLIENT_ORIGIN` as an exact origin allowlist only when the frontend is hosted on a separate origin; same-origin requests are supported without a CORS allowlist.

## Known limitations before production

- Email magic-link authentication is implemented. Active game sessions and limited dialogue history carry a seven-day expiry timestamp; expiry blocks API access. The scheduled physical-deletion migration (`202612040001_seven_day_session_retention.sql`) is applied to the Supabase project. The `noir-purge-expired-sessions` hourly cron job exists and its recorded runs succeeded; a controlled expired-row deletion test is still pending. A second database hardening migration enables RLS on the private API-secret table and removes a duplicate session-expiry index. Local archives, preferences, and access/refresh tokens remain in browser storage. Self-service export/deletion, dedicated cloud-save slots, and cross-device recovery are not yet complete.
- Server-authoritative session logic is implemented. The user has confirmed login/logout/re-login and same-account case restoration. CI still skips authenticated session/TTS tests because it has no dedicated QA access token; forged-evidence rejection, cross-user isolation, expiry, concurrency and replay handling still need live authenticated verification.
- Three SECURITY DEFINER session RPCs remain executable by the authenticated role and require a privilege review; leaked-password protection also remains disabled. Add stronger abuse controls and complete privacy/data-retention review before public launch.
- Free hosting tiers may sleep, impose quotas, or change terms; permanent zero-cost operation is not guaranteed.

## Roadmap

- [x] Establish repository security and ownership documentation.
- [x] Add React/Vite frontend and Express API scaffold.
- [x] Add server-side Gemini integration and demo case fallback.
- [x] Add baseline tests and CI workflow.
- [x] Run and inspect the initial GitHub Actions build.
- [x] Add versioned browser-local game saves with safe recovery from corrupt snapshots.
- [x] Replace the generic suspect glyph with an illustrated cinematic noir character portrait.
- [x] Add a pinboard-style evidence board with recovered, presented, and sealed states.
- [x] Add a case-completion dossier with investigation statistics and verdict summary.
- [x] Hide undiscovered evidence until the narrative unlock rule is satisfied.
- [x] Validate AI clue disclosures against the case evidence inventory.
- [x] Gate confession on the minimum evidence threshold.
- [x] Normalize evidence IDs and reject unknown/duplicate client evidence references.
- [x] Normalize AI-generated case evidence to exactly three safe, unique exhibit IDs; fall back to a known-good evidence set when the model returns an invalid inventory.
- [x] Add a second offline noir case and rotate between demo cases without a paid AI provider.
- [x] Add authenticated Supabase-backed game sessions and server-side progression authority.
- [ ] Add durable account upgrade / recovery and dedicated cloud-save slots.
- [x] Normalize Gemini PCM speech output to WAV for browser playback.
- [x] Add the 132-language Gemini 3.8 Flash TTS language selector and use the Gemini Interactions API request format.
- [ ] Complete real-browser audio testing for Gemini TTS and device-native speech fallback across representative languages and voice genders.
- [ ] Expand the scripted offline dialogue fallback beyond English and Bangla.
- [x] Add CI tests for API health, email-endpoint validation, evidence rules, production build, and desktop/mobile rendering.
- [ ] Add a dedicated authenticated QA token workflow for live session ownership, persistence, and TTS smoke tests.
- [ ] Complete account recovery, user deletion/export controls, automated expiry deletion, privacy controls, legal review and production deployment review.

## Privacy, terms, and release status

- [Privacy notice draft](docs/PRIVACY.md) — describes current browser-local storage and server / optional AI-provider processing; not yet legally approved.
- [Terms of use draft](docs/TERMS.md) — requires operator and jurisdiction-specific legal review before publication.
- [Release readiness checklist](docs/RELEASE_CHECKLIST.md) — current evidence, blockers, and release gates.
- [Project handover status](docs/PROJECT_STATUS.md) — latest verified stopping point, deployment evidence, and remaining work.
- [Server-authoritative session design](docs/SESSION_SECURITY_DESIGN.md) — implementation boundary and remaining verification.
- [Supabase storage readiness](docs/SUPABASE_STORAGE_READINESS.md) — Auth, secret-gated RPC, RLS and database integration status.
- [Manual playtest guide](docs/PLAYTEST_GUIDE.md) — the final human QA sequence for all three playable cases.

These documents are working drafts, not a declaration that the product has completed privacy, legal, security, or production review. The current status remains **early access**.

## Creator and product direction

**Created &amp; architected by Md Tanvir Ahammed Tonmoy** — Founder & Product Architect.

BLACK LOTUS / NOIR is an independent interactive mystery experience developed with AI-assisted tools under the creator's product direction and architecture. The BLACK LOTUS identity remains the focus of the experience; creator attribution is intentionally present but understated.

## Ownership and contributions

See [LICENSE](LICENSE), [TRADEMARKS.md](TRADEMARKS.md), and [SECURITY.md](SECURITY.md). No trademark registration is claimed by this repository.

Repository: https://github.com/tanvirsparklegifts/black-lotus-noir
