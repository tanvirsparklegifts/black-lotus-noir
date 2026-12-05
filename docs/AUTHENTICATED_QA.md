# Authenticated QA setup

The authenticated live smoke suite is intentionally opt-in. It uses two dedicated, non-personal Supabase test accounts and does not create users or send sign-in emails.

## GitHub Actions secrets

Create two dedicated QA users in Supabase Authentication. Do not use the owner's personal account.

For each QA user, obtain a current Supabase **access token** from a signed-in QA browser session. Add these repository Actions secrets:

- `NOIR_QA_ACCESS_TOKEN_A`: access token for QA user A (the session owner).
- `NOIR_QA_ACCESS_TOKEN_B`: access token for QA user B (cross-user isolation check).

Never commit tokens, place them in workflow logs, or paste them into ChatGPT. Access tokens expire; refresh the repository secrets before running the authenticated workflow if they have expired. Restrict repository Actions access and rotate/revoke the QA sessions after testing.

When both secrets are present, CI runs `scripts/authenticated-live-smoke.mjs`. Without both, that step is skipped; a skipped step is **not** a passed security test.

## Checks performed

- Unauthenticated session creation is rejected.
- User A can create a server-owned session.
- Hidden case truth is not returned and undiscovered evidence is redacted.
- Forged evidence identifiers are rejected.
- An interrogation turn advances server-owned state and survives reload.
- User B cannot read user A's session.
- Bangla TTS returns a RIFF/WAVE payload for both configured voice choices.

The TTS checks validate server-side audio generation and WAV container integrity only. They do **not** prove that audio plays correctly on a physical Android device. Record device model, Android version, browser version, selected language/voice, playback result, and measured latency in the playtest record.

## Still outside this automated suite

- Android device playback and microphone/transcription behavior.
- Full three-case gameplay, confession/failure/replay paths, and archive restoration.
- Expiry behavior, stale/concurrent turn handling, and request replay/idempotency.
- Accessibility, provider quota/failure drills, and independent security review.

Keep the release classification at early-access prototype / NO-GO until each launch blocker has its own evidence.
