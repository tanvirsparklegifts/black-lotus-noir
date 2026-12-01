# BLACK LOTUS / NOIR — Privacy Notice (Draft)

**Status:** Pre-launch draft — review and approve before public release.  
**Last updated:** 30 November 2026.

This notice describes the current early-access version of BLACK LOTUS / NOIR. It is not a substitute for jurisdiction-specific legal review.

## 1. Current product behavior

- The current player interface uses passwordless Supabase email magic-link authentication. After sign-in, the active game session, case progression, and limited conversation transcript are stored in the BLACK LOTUS Supabase database under the authenticated user. The user confirmed login, sign-out, re-login, and restoration of the same case state on 1 December 2026. Email sign-in depends on the operator's email-provider, SMTP, and redirect-URL configuration. A legacy anonymous-auth API endpoint remains in the server but is not the current UI flow.
- The browser also keeps interface preferences, a local case archive, and Supabase access/refresh tokens in local storage so the same browser can resume its session. Clearing browser storage can remove the local archive and authentication tokens. Server sessions have a seven-day expiry timestamp and are rejected by the API after expiry; this expiry is not proof that the database row or associated transcript has been physically deleted. A verified deletion/cleanup process must be implemented and tested before launch.
- The game sends gameplay requests to the BLACK LOTUS / NOIR application server so the server can return case and interrogation responses. Automated systems process gameplay dialogue and progression; this is an AI-assisted fictional entertainment service, not a human investigation.
- The application is hosted by Render. Render may process technical information such as IP address, request metadata, and service logs as part of hosting, security, and operations. Supabase provides authentication and database hosting and processes the player's email-authenticated account identifier, session state, and game dialogue. Consult Render's current privacy documentation for its processing details.
- When a Gemini API key is configured by the operator, text submitted for AI interrogation, case generation, or voice generation may be sent to Google's Gemini service for processing. AI features are not available when the server-side key is absent; the offline scripted mode is used instead. Consult Google's current terms and privacy documentation for its processing details.
- Microphone use is optional and text-only input remains available. Before the first microphone use, the interface asks the player to acknowledge audio processing. In Auto language mode, the browser records a short clip of up to 10 seconds and sends it to the BLACK LOTUS / NOIR server over HTTPS; the server forwards the clip to Google Gemini for transcription and automatic language detection. The resulting transcript is used for the interrogation request. The app does not intentionally persist raw microphone recordings in Supabase or application storage. Gemini processes the audio under Google's applicable terms, privacy policy, and account settings; the operator must verify provider retention and training settings before launch. If the player manually selects a fixed locale, the browser's speech-recognition implementation may process the microphone audio instead, subject to that browser/provider's practices. The consent acknowledgement is stored locally in the browser.
- Do not submit passwords, payment details, government identifiers, voiceprints, confidential business information, or other sensitive personal information in game messages.

## 2. Data and storage

Local game data may remain in the browser until the user clears site data or local storage. Clearing it can remove saved progress. The current release does not offer a self-service export, correction, consent-withdrawal, or deletion control for cloud sessions. Before launch, the operator must publish a monitored privacy contact and implement a documented process to verify and respond to access, copy/portability, correction, objection, consent-withdrawal, and erasure requests. The contact cannot remain a placeholder.

The application should not be represented as collecting no data: hosting and network infrastructure may process technical request data, and configured AI features process submitted content through the selected provider.

## 3. Sharing and service providers

Gameplay content is processed by the application server and stored in the session database while the session is retained. Supabase Auth authenticates the player through passwordless email sign-in. If Gemini features are enabled, relevant prompts, microphone audio clips submitted for transcription, and gameplay dialogue submitted for voice generation are sent to Google Gemini. The application is hosted by Render. Provider processing, retention, and international-transfer terms are governed by those providers' current policies and the operator's account configuration.

## 4. Automated processing and applicable law

The service uses automated systems to process gameplay text and generate fictional dialogue. This processing is disclosed here and in the in-product notice. Users can choose text input instead of microphone input. No consequential decisions about a real person are intended to be made by this game.

For Bangladesh-facing services, the Personal Data Protection Act, 2026 (Act No. 63 of 2026) is relevant, including its requirements on lawful basis and consent, notice, processor oversight, data-subject access/portability/correction/erasure rights, security, breach response, and cross-border transfers. The Act is deemed effective from 6 November 2025 except the specified delayed provisions. Supabase is configured in Singapore; the operator must document the actual Render and Google processing locations and assess the transfer conditions before launch. The authentic Bangla Gazette text is available through the [official Gazette PDF](https://vdpo.org/laws/bangladesh/personal-data-protection-act-63-2026-official-bangla.pdf). This draft is not a legal compliance determination.

## 5. Children and eligibility

Age eligibility and parental-consent requirements must be confirmed for the countries where the product is offered before public launch. Do not launch targeted services to children until those requirements and appropriate safeguards have been reviewed.

## 6. Security

The project uses server-side storage for provider credentials and applies request-size limits, rate limiting, security headers, and origin checks. These measures reduce risk but do not guarantee security. The cloud-session build stores authoritative case and interrogation progression server-side. Login, sign-out, re-login, and same-account case restoration have been user-confirmed; cross-user isolation, forged-evidence, concurrency, replay, expiry deletion, and independent security assessment remain incomplete.

## 7. Changes and contact

This notice must be updated when accounts, analytics, payments, additional providers, or new data flows are introduced. Before launch, publish a monitored privacy contact and identify the legal entity or operator responsible for the service.

## 8. Pre-launch publication checklist

- [ ] Confirm the operating entity, registered address, and monitored privacy contact.
- [ ] Implement scheduled physical deletion of expired sessions and test user-requested deletion across Supabase, browser storage, logs, and any provider-held content where applicable.
- [ ] Add an in-product privacy notice and affirmative consent before microphone/speech recognition and AI processing; provide a text-only path.
- [ ] Publish the data-subject request channel and an operational workflow for access, portability, correction, objection, withdrawal, and erasure requests.
- [ ] Obtain Bangladesh counsel's review of the Personal Data Protection Act, 2026 and the cross-border processing path (Render/Supabase Singapore; Google AI processing region depends on provider configuration).
- [ ] Review Render, Supabase, and Google Gemini contractual terms, subprocessors, international transfer terms, and retention settings.
- [ ] Confirm age eligibility, lawful basis, consent, and international-transfer requirements for launch markets.
- [x] Add user-facing links to this notice in the application.
- [ ] Re-review after any new analytics, authentication, database, payment, or advertising integration.
