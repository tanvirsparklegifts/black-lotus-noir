# BLACK LOTUS / NOIR — Pre-launch Legal Review

**Review date:** 30 November 2026  
**Status:** Preliminary issue-spotting review only; not legal advice, a legal opinion, or approval to launch.

## Executive assessment

The current Privacy Notice and Terms are correctly labelled as drafts. They are **not ready for publication as final binding documents**. The product has unresolved operator identity/contact, data-subject request, deletion/retention, consent, and international-transfer items. Do not remove the draft labels or present the documents as legally approved until Bangladesh-qualified counsel reviews the actual service configuration and the operator's legal identity.

## Applicable Bangladesh framework

The Personal Data Protection Act, 2026 (Act No. 63 of 2026) was published on 10 April 2026. Section 1(3) deems most provisions effective from 6 November 2025, with the specified delayed provisions taking effect on a later government-notified date. The Act has territorial/extraterritorial reach relevant to services offered to people in Bangladesh and processing connected with people located in Bangladesh.

The Act defines personal data broadly, includes biometric/voiceprint and criminal-offence/accusation data in sensitive personal data, and defines consent as informed, explicit, specific, and freely given. The product should therefore warn users not to enter real-person allegations, identity documents, voiceprints, or other sensitive personal information into fictional gameplay.

## Findings and required actions

1. **Controller / operator identity — BLOCKER**
   - Identify the legal person or individual acting as the data-fiduciary/operator, registered/business address where applicable, and a monitored privacy contact.
   - Do not invent a company identity or publish a personal contact address without operator approval.

2. **Lawful basis, notice, and consent — BLOCKER**
   - Give a concise notice before collecting/storing player identifiers, gameplay dialogue, session state, and microphone transcripts.
   - Obtain a clear affirmative choice for optional microphone/speech-recognition and AI-provider processing; keep a text-only route.
   - Explain passwordless email magic-link Supabase authentication, including the purpose of each data category. Note that a legacy anonymous-auth endpoint exists in the server but is not exposed in the current UI.

3. **Data-subject rights — BLOCKER**
   - Build a working process for access/copy/portability, correction, objection, consent withdrawal, and erasure requests.
   - Identify how a requester can be verified for email-authenticated accounts and how local browser data is handled.
   - The current product has no self-service export/deletion UI and no published monitored privacy contact.

4. **Retention and deletion — BLOCKER**
   - The database records a seven-day `expires_at` timestamp and the API rejects expired sessions, but expiry is not physical deletion.
   - Implement and test scheduled deletion of expired rows and define retention for logs, backups, browser archives, and provider-side content.
   - Privacy/Terms wording must distinguish access expiry from actual deletion.

5. **Processor and international-transfer controls — BLOCKER**
   - Supabase project is configured in Singapore. Confirm Render's actual service region and the Google Gemini processing location/configuration.
   - Review current processor terms, subprocessors, retention, security commitments, and transfer safeguards; document recipients and transfer basis in the notice.
   - Obtain Bangladesh counsel's view on the Act's section 29 transfer conditions and any applicable implementing rules or regulator directions.

6. **Sensitive content and minors — HIGH**
   - Explicitly prohibit entry of real-world criminal allegations, health, financial, biometric/voiceprint, government-ID, and precise-location data.
   - Set a clear minimum age and implement guardian consent/age controls if minors may use the service. The Act defines a child as under 18 unless otherwise prescribed.

7. **Security and breach response — HIGH**
   - Keep the server-authoritative session design, rate limits, secrets server-side, RLS, and cross-user isolation tests.
   - Prepare an incident response runbook and assess the statutory notification trigger/timing with counsel.
   - Supabase currently reports three SECURITY DEFINER RPC functions callable by authenticated users (guarded by an additional high-entropy server secret) and two RLS-enabled tables with no client policies. Review these warnings and document why the RPC pattern is safe or replace it with a service-role-only design before launch.

8. **Terms completeness — BLOCKER**
   - Confirm governing law, dispute procedure, effective date, support channel, responsible operator, consumer rights, and any age/availability restrictions.
   - Do not rely on broad disclaimers to exclude mandatory statutory rights.

## Launch decision

**NO-GO for public launch at this time.** The documents may remain in the repository as clearly labelled pre-launch drafts. Re-open this review after the operator identity/contact is confirmed, the data-rights and deletion workflows are implemented, provider/transfer locations are documented, and Bangladesh counsel has reviewed the final service configuration.
