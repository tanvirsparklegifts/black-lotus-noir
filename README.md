# BLACK LOTUS — NOIR

**An AI-powered interactive noir mystery experience.**

BLACK LOTUS is an independent product initiative under EliteAxis Global. NOIR focuses on investigative storytelling, evidence analysis, character dialogue, and persistent player decisions.

> **Status:** Foundation and audit in progress. This document describes intended behavior; features are not production-ready until implemented and tested.

## Product direction

- Branching investigative dialogue and case progression.
- Evidence discovery, clue relationships, and contradiction analysis.
- Character memory and stateful conversations.
- Server-authoritative Patience and Suspicion systems.
- AI-assisted narrative with deterministic fallback.
- Responsive, accessible web experience.

## Project boundaries

This repository is dedicated to BLACK LOTUS / NOIR. It is separate from AETHERON, Aetherium Vault, and other EliteAxis Global projects. Shared infrastructure may be integrated later through documented interfaces; source code and release histories remain separate.

## Planned architecture

| Layer | Responsibility |
|---|---|
| Web client | Interface, dialogue, evidence board |
| API service | Authentication, case orchestration, validation |
| Narrative adapter | Server-side AI integration and fallback |
| Game state | Patience, Suspicion, clues, flags, decisions |
| Persistence | Case progress and conversation history |
| Operations | Configuration, logging, tests, deployment |

## Security baseline

- Never expose provider API keys in browser code.
- Keep secrets in server-side environment variables.
- Commit placeholders only; never commit real credentials.
- Validate model output before using it in game state.
- Treat model-generated text as untrusted input.
- Document data retention and deletion before launch.

## $0 initial-budget deployment

The project will target suitable free tiers where available. Quotas, sleep behavior, build limits, and provider terms can change; uninterrupted uptime and permanent zero-cost hosting are not guaranteed.

## Roadmap

- [ ] Inventory source code and dependencies.
- [ ] Audit and remove client-side AI secrets.
- [ ] Implement a server-side AI adapter and scripted fallback.
- [ ] Correct clue discovery and unlock conditions.
- [ ] Persist case history and player state.
- [ ] Validate AI responses before state transitions.
- [ ] Audit audio lifecycle, accessibility, and responsive behavior.
- [ ] Add automated tests and CI.
- [ ] Complete privacy, licensing, and deployment documentation.

## Ownership and contributions

See [LICENSE](LICENSE), [TRADEMARKS.md](TRADEMARKS.md), and [SECURITY.md](SECURITY.md). No trademark registration is claimed by this repository.

Repository: https://github.com/tanvirsparklegifts/black-lotus-noir
