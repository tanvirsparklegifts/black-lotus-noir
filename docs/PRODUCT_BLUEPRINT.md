# BLACK LOTUS / NOIR — Product & Launch Blueprint

**Document status:** Approved product direction; implementation is staged.  
**Current product classification:** Early-access prototype, not a production launch build.  
**Repository:** https://github.com/tanvirsparklegifts/black-lotus-noir  
**Live prototype:** https://black-lotus-noir.onrender.com

## 1. Product definition

BLACK LOTUS / NOIR is a story-driven detective game and AI interrogation simulator. The core experience is a sustained contest of reasoning between the player and believable suspects. It is not a short question-and-answer quiz and it must not award a culprit after a handful of generic questions.

The product has three connected experiences:

1. **Story Investigation** — original, authored mystery cases with a fixed canonical truth, designed clue paths, multiple suspects, and authored endings.
2. **Open Interrogation Sandbox** — user-created fictional scenarios, suspects, evidence, and free-form dialogue. The AI role-plays within the scenario rules.
3. **Personal Case Lab** — private, user-owned fictional or educational case workspaces, with save/resume, evidence notes, and separate case histories.

A fourth supporting area, **Detective Academy**, can teach evidence evaluation, timelines, reasoning, and investigative procedure. It must clearly distinguish educational simulation from professional legal or forensic advice.

## 2. Design principles

- **Earned deductions:** a suspect is not exposed by a few generic turns. Important deductions require multiple independent clues and a coherent timeline.
- **No artificial repetition:** longer interrogations must add new information, test a claim, or reveal a contradiction. Do not pad sessions with repeated questions.
- **Fair difficulty:** hard but solvable. Every decisive conclusion must be supported by clues available to a careful player.
- **Canonical truth:** authored story cases have a fixed solution. AI dialogue may vary, but it cannot silently rewrite the culprit, motive, timeline, or evidence.
- **Multiple paths:** players can investigate in different orders and still reach a logically consistent solution.
- **No forced confession:** a suspect may deny, evade, stay silent, or confess falsely. A confession is one piece of evidence, not proof by itself.
- **Player agency:** free-form questions are allowed; suggested prompts are optional.
- **Transparent uncertainty:** the detective engine may return unresolved or inconclusive rather than invent certainty.

## 3. Adaptive interrogation loop

Each suspect should have a structured profile:

- public identity and relationship to the victim;
- personality and conversational style;
- knowledge boundaries (what they know, do not know, and could plausibly know);
- secrets, loyalties, fears, and motives;
- initial account and alibi;
- claims that can be checked against the timeline;
- deception / evasion strategies and stress response;
- evidence-specific reactions;
- confession conditions and false-confession risk.

An interrogation should progress through meaningful phases, not a fixed number of turns:

1. Baseline account and rapport.
2. Background, relationships, and motive exploration.
3. Timeline and opportunity testing.
4. Independent corroboration (records, witnesses, physical evidence).
5. Contradiction testing against prior statements.
6. Evidence confrontation and alternative explanations.
7. Cross-suspect corroboration.
8. Final synthesis and player verdict.

A phase advances only when its objectives are met or the player chooses to move on. A strong case can require many turns and revisits. The system should track claim IDs and statement history so a suspect cannot conveniently forget earlier answers.

### Difficulty model

Difficulty should come from evidence ambiguity, suspect sophistication, conflicting witness accounts, incomplete records, and competing hypotheses—not from hiding every useful clue or making the AI arbitrarily uncooperative.

- **Beginner:** clearer evidence links, fewer suspects, more guidance.
- **Advanced:** conflicting alibis, partial corroboration, more red herrings.
- **Expert:** several plausible hypotheses, evidence provenance checks, subtle contradictions, and fewer hints.

Do not implement a simple “ask N questions then confess” counter. Confession eligibility should depend on validated case-specific conditions, and a suspect may still refuse to confess.

## 4. Detective reasoning engine

The engine should be deterministic where correctness matters and generative only where narrative variation helps.

Required services, introduced incrementally:

- **Case State Manager:** authoritative case progress and phase transitions.
- **Suspect Memory:** stores claims, revisions, knowledge boundaries, and prior dialogue.
- **Evidence Registry:** evidence provenance, discovery conditions, chain-of-custody metadata, and reliability.
- **Timeline Engine:** event ordering, time windows, travel constraints, and alibi conflicts.
- **Contradiction Engine:** compares claims with evidence and earlier statements.
- **Hypothesis Manager:** maintains multiple explanations and supporting / opposing evidence.
- **Interrogation Director:** chooses useful follow-up topics based on gaps, not repetitive scripts.
- **Verdict Engine:** outputs supported, unsupported, and unresolved findings with reasons.
- **Narrative Adapter:** optional AI-generated dialogue, constrained by the canonical case facts.
- **Fallback Dialogue:** playable deterministic behavior when the AI provider is unavailable.

AI output must be schema-validated and treated as untrusted text. It cannot create decisive evidence, change the canonical truth, or set a final verdict without deterministic validation.

## 5. Authored case package

Each official case is a versioned content package. The authoring team must complete the full case bible before publishing a case.

Required content:

- manifest, title, synopsis, setting, content warnings, difficulty, estimated duration;
- canonical truth and culprit (kept server-side; never sent to the client before reveal);
- victim and suspect biographies;
- suspect knowledge boundaries, motives, secrets, relationships, and alibis;
- event timeline with time windows and source references;
- evidence catalogue with provenance, reliability, unlock rules, and links to hypotheses;
- witness statements and alternative explanations;
- interrogation topics, claim IDs, response intent, and contradiction triggers;
- red herrings that have a fair explanation;
- multiple endings and verdict criteria;
- hints, accessibility notes, localization strings, and replay variations;
- automated case validation and playtest notes.

Suggested initial premium case target (not a hard rule): 5–8 suspects, 25–45 meaningful evidence items / clues, 6–10 investigation phases, and 2–4 endings. Increase content only when every item serves the mystery. A 45–90 minute target is suitable for a substantial launch case, subject to playtesting.

The public client must receive only currently discoverable information. The canonical solution, locked clues, and hidden suspect facts remain server-side.

## 6. Suggested repository structure

Keep the existing React/Vite + Express stack. Refactor gradually; do not replace the working prototype in one risky rewrite.

```text
client/
  components/
  pages/
  interrogation/
  evidence-board/
  archive/
server/
  routes/
  services/
  middleware/
engine/
  case-state/
  suspect-memory/
  evidence/
  timeline/
  contradictions/
  hypotheses/
  interrogation-director/
  verdict/
  narrative-adapter/
cases/
  case-001/
  case-002/
  case-schema/
sandbox/
personal-lab/
database/
tests/
docs/
```

File count is not a quality metric. A sensible first commercial MVP may grow to roughly 40–60 source/config/test files, but modules should be split when there is a clear responsibility and test boundary. Case content files are separate from application source files.

## 7. Initial market package

Recommended staged launch:

### Public prototype / closed beta
- Existing live NOIR experience.
- Two fallback demo cases.
- Interrogation, evidence board, and browser-local archive.
- Clear prototype label and known-limitations disclosure.
- Invite a small tester group; gather bugs and session feedback.

### Commercial MVP
- Three fully playtested original Story Investigation cases.
- One tutorial and two practice scenarios (these may be shorter than premium cases).
- Open Interrogation Sandbox with usage limits.
- Personal Case Lab with explicit privacy and deletion controls.
- Save/resume and reliable case isolation.
- English at first; add Bangla after localization QA.
- Feedback, crash/error monitoring, support contact, and approved legal notices.

### Expansion
- Community case creation and moderation.
- Detective Academy.
- Global ranking only after server-authoritative sessions and anti-cheat controls exist.
- Additional languages, case packs, seasonal events, and team / classroom options.

## 8. Business packaging

- **Free:** tutorial, selected practice content, limited sandbox credits.
- **Detective:** full launch story pack and expanded investigation features.
- **Elite:** Personal Case Lab, larger usage allowance, and premium case packs.

Do not promise unlimited free AI. Meter AI requests, cap context length, cache safe reusable content, and provide a scripted fallback. Publish clear usage limits and disclose that provider quotas and hosting terms can change.

## 9. Privacy, safety, and trust

- Treat Personal Case Lab as private by default; separate it from public Story Cases.
- Do not use personal-case content for public community sharing unless the user explicitly chooses to publish it.
- Provide export and deletion paths before inviting users to store sensitive material.
- Warn users not to upload real confidential records, private identifiers, or unredacted personal data.
- Real-world cases are for educational / fictionalized analysis only. Do not identify a real person as guilty from unverified claims or simulate access to evidence that was not supplied.
- Keep secrets server-side; redact logs; set retention rules; protect account and case ownership.
- Obtain jurisdiction-specific privacy, consumer, age, and terms review before a commercial launch.

## 10. Acceptance criteria before a public beta

- [ ] A player can complete each launch case from start to a justified ending without a soft lock.
- [ ] A case can require extended interrogation without repetitive filler.
- [ ] Suspect memory preserves earlier statements across sessions.
- [ ] Free-form questions work; suggested prompts are not mandatory.
- [ ] Each decisive accusation cites at least two independent supporting evidence sources, with contradictory evidence surfaced.
- [ ] False confession and innocent-suspect paths are testable.
- [ ] AI outage / quota exhaustion does not corrupt case state.
- [ ] Hidden solution data is not sent to the browser before the reveal.
- [ ] Personal cases are isolated and can be deleted.
- [ ] Mobile and desktop gameplay, accessibility basics, and browser refresh / resume are tested.
- [ ] Live API smoke tests, security checks, approved notices, support contact, and usage limits are complete.

## 11. Repository audit snapshot — 2026-11-30

The current repository contains 25 tracked files in the inspected main-branch tree. It is a compact React/Vite + Express prototype with one main game UI component, a small game-engine utility module, browser-local persistence, two authored fallback cases, baseline tests, and release/security documentation.

Implemented and documented:
- live Render deployment on the free plan;
- optional server-side Gemini integration and scripted fallback;
- two fallback cases;
- basic evidence normalization, clue disclosure checks, and a minimum-evidence confession gate;
- browser-local save and searchable case archive;
- baseline Node tests and CI workflow.

Not yet implemented / not proven:
- the three complete product modes described above;
- adaptive suspect memory and persistent claim-level contradiction tracking;
- robust timeline / hypothesis / evidence-provenance reasoning;
- a complete multi-suspect, multi-ending premium story package;
- authenticated accounts, cloud saves, private-case isolation, and deletion/export controls;
- server-authoritative sessions (the current API still accepts client-supplied case state);
- real-browser end-to-end gameplay and audio QA;
- external production smoke tests, monitoring, full security review, and approved legal/privacy notices.

**Release recommendation:** keep the current URL available as an explicitly labelled early-access prototype or invite-only test. Do not describe it as a finished global commercial launch until the public-beta acceptance criteria are evidenced. A documentation commit does not implement the roadmap or make the product launch-ready.
