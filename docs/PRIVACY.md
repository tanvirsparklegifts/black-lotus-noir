# BLACK LOTUS / NOIR — Privacy Notice (Draft)

**Status:** Pre-launch draft — review and approve before public release.  
**Last updated:** 29 November 2026.

This notice describes the current early-access version of BLACK LOTUS / NOIR. It is not a substitute for jurisdiction-specific legal review.

## 1. Current product behavior

- The current game stores game progress and conversation history in browser local storage on the device used to play. It does not currently provide player accounts, cross-device sync, or cloud-save functionality.
- The game sends gameplay requests to the BLACK LOTUS / NOIR application server so the server can return case and interrogation responses.
- The application is hosted by Render. Render may process technical information such as IP address, request metadata, and service logs as part of hosting, security, and operations. Consult Render's current privacy documentation for its processing details.
- When a Gemini API key is configured by the operator, text submitted for AI interrogation, case generation, or voice generation may be sent to Google's Gemini service for processing. AI features are not available when the server-side key is absent; the offline scripted mode is used instead. Consult Google's current terms and privacy documentation for its processing details.
- Do not submit passwords, payment details, government identifiers, confidential business information, or other sensitive personal information in game messages.

## 2. Data and storage

Local game data may remain in the browser until the user clears site data or local storage. Clearing it can remove saved progress. The current release does not offer an account-based deletion or export workflow because player accounts and cloud saves are not implemented.

The application should not be represented as collecting no data: hosting and network infrastructure may process technical request data, and configured AI features process submitted content through the selected provider.

## 3. Sharing and service providers

Gameplay content is processed by the application server. If Gemini features are enabled, relevant content is sent to Google Gemini. The application is hosted by Render. Provider processing, retention, and international-transfer terms are governed by those providers' current policies and the operator's account configuration.

## 4. Children and eligibility

Age eligibility and parental-consent requirements must be confirmed for the countries where the product is offered before public launch. Do not launch targeted services to children until those requirements and appropriate safeguards have been reviewed.

## 5. Security

The project uses server-side storage for provider credentials and applies request-size limits, rate limiting, security headers, and origin checks. These measures reduce risk but do not guarantee security. The current game API is not fully server-authoritative, and the product has not completed an independent security assessment.

## 6. Changes and contact

This notice must be updated when accounts, analytics, payments, additional providers, or new data flows are introduced. Before launch, publish a monitored privacy contact and identify the legal entity or operator responsible for the service.

## 7. Pre-launch publication checklist

- [ ] Confirm the operating entity and privacy contact.
- [ ] Review Render and Google Gemini contractual terms and retention settings.
- [ ] Confirm age eligibility, lawful basis, consent, and international-transfer requirements for launch markets.
- [ ] Add user-facing links to this notice in the application.
- [ ] Re-review after any new analytics, authentication, database, payment, or advertising integration.
