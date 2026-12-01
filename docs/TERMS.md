# BLACK LOTUS / NOIR — Terms of Use (Draft)

**Status:** Pre-launch draft — legal review and operator approval required.  
**Last updated:** 30 November 2026.

These draft terms describe the intended use of the current early-access game. They are not a final legal agreement and should not be published as binding terms until the operator has confirmed the responsible legal entity, governing law, dispute process, and required consumer disclosures.

## 1. The experience

BLACK LOTUS / NOIR is an interactive fictional mystery experience. Characters, events, dialogue, and cases are fictional or generated for entertainment. The product is not a professional, legal, financial, medical, investigative, or emergency service.

## 2. Acceptable use

You must not:
- attempt to disrupt, overload, probe, or gain unauthorized access to the service;
- upload malware or attempt to exploit the application or its hosting;
- use the service to violate another person's rights or applicable law;
- submit sensitive personal information or credentials through game dialogue.

The operator may restrict access to protect the service, investigate abuse, or comply with legal obligations, subject to applicable law.

## 3. Early access and availability

The current service is an early-access prototype. Features may change, be interrupted, or be removed. Hosting on a free tier may involve cold starts, quotas, suspension, or provider changes. No uptime commitment or service-level agreement is offered.

The current player interface uses passwordless Supabase email magic-link sign-in. After authentication, the application stores active case progression and limited dialogue history in a cloud session with a seven-day expiry timestamp. Expiry blocks further API access but does not itself confirm physical deletion of the database record; a tested deletion/cleanup process is still a pre-launch requirement. The user has confirmed login, sign-out, re-login, and same-account case-state restoration. The browser also stores a local archive, interface preferences, and authentication tokens. Clearing browser storage may remove local archive data and tokens. Cross-device recovery and dedicated cloud-save slots have not been fully verified. The operator may expire sessions earlier for security or operational reasons.

## 4. Intellectual property

The BLACK LOTUS / NOIR name, branding, original product materials, and repository contents are subject to the ownership and license notices published with the project. No trademark registration is claimed merely by publication of this repository. Do not assume that third-party names, marks, or assets are owned by the project.

## 5. AI-generated content

Where enabled, AI services may process submitted detective dialogue and generate suspect dialogue, cases, and audio. Before first microphone use, the player is asked to acknowledge audio processing. In Auto language mode, short microphone recordings (up to 10 seconds) are sent to the application server and Google Gemini for transcription and language detection; fixed-locale browser speech recognition may instead use the browser's selected recognition provider. Raw microphone audio is not intentionally stored by BLACK LOTUS / NOIR. Text-only input remains available. Outputs may be inaccurate, inconsistent, or unsuitable. The operator does not guarantee that generated content is unique or error-free. AI-generated content is part of a fictional entertainment experience and should not be treated as factual reporting.

## 6. Disclaimers and liability

The service is provided on an early-access basis and, to the extent permitted by applicable law, without guarantees that it will be uninterrupted, error-free, secure, or suitable for a particular purpose. Nothing in these draft terms excludes rights or remedies that cannot lawfully be excluded.

Any final limitation-of-liability language, consumer rights, governing law, and dispute process must be reviewed and completed for the actual launch jurisdictions before publication.

## 7. Changes and contact

The operator may revise the service and these terms. Before launch, publish an effective date, responsible legal entity, registered address, support/privacy contact, governing-law provision, dispute process, and a process for handling user complaints, data-subject requests, and legal requests. These draft terms do not waive mandatory consumer or data-protection rights.
