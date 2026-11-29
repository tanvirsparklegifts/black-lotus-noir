# NOIR Architecture (planned)

## Scope

NOIR is the interactive investigative experience within BLACK LOTUS. This is a
target architecture, not evidence that each component is already implemented.

## Request flow

1. The browser sends a player action to the application API.
2. The API authenticates and validates the action and current case state.
3. The case engine resolves deterministic rules: clue availability, flags,
   Patience, Suspicion, and progression.
4. The narrative adapter may request AI dialogue using server-side credentials.
5. A response validator checks schema, length, allowed actions, and transitions.
6. The browser stores a versioned local snapshot and returns to it after refresh. This is device-local persistence, not cloud persistence.
7. If the AI provider is unavailable, a scripted path keeps the case playable.

## Trust boundaries

- Browser input is untrusted.
- Model output is untrusted and must never execute code or directly mutate state.
- Provider credentials belong only in server-side secret storage.
- Persistence access must be scoped to the authenticated player and case.
- Logs must not contain secrets or unnecessary personal data.

## Game-state invariants

- A clue is not discovered merely because it exists in the case dataset.
- Clues become available only after their unlock conditions are satisfied.
- The API normalizes exhibit records, ignores client-supplied initial-discovery flags, and filters discovered/presented IDs to unique identifiers in the active case inventory.
- This is input hygiene, not session authority: a client can still forge valid evidence IDs in requests. A server-owned session and signed/opaque state are required before public competitive play.
- Replaying a request must not duplicate irreversible state changes.
- Case history currently survives refresh in browser local storage; authenticated cloud persistence is not yet implemented.
- AI may suggest narrative content, but deterministic rules decide validity.

## Initial implementation sequence

1. Inspect the existing source tree and identify framework/runtime.
2. Trace AI calls and remove client-side secrets.
3. Define typed schemas for actions, clues, characters, and state.
4. Implement server-side AI adapter plus deterministic fallback.
5. Implement clue unlock rules and server-authoritative state.
6. Add persistence and migration strategy.
7. Add unit/integration tests and CI checks.
8. Verify privacy, deployment, and operational limits before release.
